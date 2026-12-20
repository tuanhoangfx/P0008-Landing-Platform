#!/usr/bin/env node
/**
 * SSOT gate for product landing sites. Fails when:
 *  - a site config/content is incomplete, or a template token has no landing.json text (dry render);
 *  - a site has no hosting entry, or its entry/manifest disagree (domain, productRoot, build, registryKey);
 *  - a `staticSite` hosting entry builds from outside P0008 (a hand-rolled landing).
 * Warns (exit 0) about known migration debt: product-local landing code outside the platform.
 *
 *   node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs [--json] [--verify-live]
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createContent, expandSections, renderPage, sectionsOf } from "../engine/render.mjs";
import { devRoot, listSites, loadSite, platformRoot, sectionsDir } from "../engine/site.mjs";

const { LENOVO_SPA_PRODUCTS } = await import(new URL(`file:///${path.join(devRoot, "Tool/scripts/lib/lenovo-spa-products.mjs").replace(/\\/g, "/")}`));
const verifyLive = process.argv.includes("--verify-live");
const failures = [];
const warnings = [];
const passes = [];
const liveChecks = [];
const rel = (p) => path.relative(devRoot, p).replace(/\\/g, "/");

let cachedGhToken = null;
function getGhToken() {
  if (cachedGhToken !== null) return cachedGhToken;
  const fromEnv = String(process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "").trim();
  if (fromEnv) {
    cachedGhToken = fromEnv;
    return cachedGhToken;
  }
  const res = spawnSync("gh", ["auth", "token"], { encoding: "utf8", shell: process.platform === "win32" });
  cachedGhToken = res.status === 0 ? String(res.stdout || "").trim() : "";
  return cachedGhToken;
}

async function checkGhPrivateReleaseAsset(downloadUrl) {
  const m = String(downloadUrl).match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/releases\/download\/([^/]+)\/(.+)$/);
  if (!m) return null;
  const [, repo, tag, assetName] = m;
  const token = getGhToken();
  if (!token) return null;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "P0008-AuditSites/1.0",
      },
    });
    if (!res.ok) return null;
    const relData = await res.json();
    const asset = (relData.assets || []).find((a) => a.name === assetName && a.state === "uploaded");
    if (!asset) return null;
    return { repo, tag, assetName, size: asset.size };
  } catch {
    return null;
  }
}

async function checkLiveUrl(url, { method = "HEAD", expectText = null, expectMinBytes = 0, expectExactBytes = 0 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const reqMethod = expectText ? "GET" : method;
    let res = await fetch(url, { method: reqMethod, redirect: "follow", signal: controller.signal });
    if (!expectText && reqMethod === "HEAD" && (res.status === 405 || res.status === 403)) {
      res = await fetch(url, {
        method: "GET",
        headers: { Range: "bytes=0-0" },
        redirect: "follow",
        signal: controller.signal,
      });
    }
    if (!res.ok && res.status !== 206) {
      return { ok: false, reason: `HTTP ${res.status}` };
    }
    const lenHeader = Number(res.headers.get("content-length") || 0);
    if (expectExactBytes > 0 && reqMethod === "HEAD" && lenHeader > 0 && lenHeader !== expectExactBytes) {
      return { ok: false, reason: `content-length ${lenHeader} ≠ local ${expectExactBytes}` };
    }
    if (expectMinBytes > 0 && reqMethod === "HEAD" && lenHeader > 0 && lenHeader < expectMinBytes) {
      return { ok: false, reason: `content-length ${lenHeader} < ${expectMinBytes}` };
    }
    if (expectText) {
      const body = await res.text();
      if (!body.includes(expectText)) {
        return { ok: false, reason: `body missing expected "${expectText}"` };
      }
    }
    return { ok: true, status: res.status, bytes: lenHeader };
  } catch (err) {
    return { ok: false, reason: err?.message || String(err) };
  } finally {
    clearTimeout(timer);
  }
}

for (const id of listSites()) {
  const site = loadSite(id);
  const c = site.config;
  for (const k of ["id", "name", "product", "registryKey", "template", "origin", "base", "langs"]) if (!c[k]) failures.push(`${id}: site.config.json missing "${k}"`);
  if (c.id !== id) failures.push(`${id}: config id "${c.id}" ≠ folder`);
  for (const f of ["chapters", "steps", "features", "faq", "landing"]) if (!fs.existsSync(path.join(site.dir, `content/${f}.json`))) failures.push(`${id}: content/${f}.json missing`);

  // Dry render every template page in every language: catches missing copy before a build does.
  const ctx = createContent(site.dir);
  const pages = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".html") && pages.push(path.join(d, e.name))));
  walk(site.templateDir);
  for (const lang of c.langs ?? ["vi"]) {
    for (const file of pages) {
      const name = path.relative(site.templateDir, file).replace(/\\/g, "/");
      if (lang !== c.langs[0] && name === "404.html") continue;
      const chapter = name === "guide/_chapter.html" ? ctx.chapters[0]?.id : null;
      try {
        renderPage(expandSections(fs.readFileSync(file, "utf8"), sectionsDir).replaceAll("<!--chapter-id-->", chapter ?? ""), ctx, {
          file: `${lang}/${name}`, base: site.base, lang, path: "/", chapter, vars: new Proxy({}, { has: () => true, get: () => "" }),
        });
      } catch (e) {
        failures.push(`${id}: ${lang}/${name} — ${e.message}`);
      }
    }
    for (const s of ctx.steps) if (!s[`title_${lang}`]) warnings.push(`${id}: step ${s.id} has no title_${lang}`);
  }
  for (const s of ctx.steps) if (s.shot && !ctx.hasPublic(s.shot)) failures.push(`${id}: step ${s.id} shot ${s.shot} missing in public/`);

  // Tutorial video & bilingual WebVTT subtitle coverage audit.
  const siteLangs = c.langs ?? ["vi"];
  const videoDir = path.join(site.dir, "public/video");
  const tutorialMp4 = path.join(videoDir, "tutorial.mp4");
  const hasTutorialVideo = fs.existsSync(tutorialMp4);
  if (hasTutorialVideo) {
    const mp4Bytes = fs.statSync(tutorialMp4).size;
    if (mp4Bytes < 10_000) failures.push(`${id}: public/video/tutorial.mp4 is too small (${mp4Bytes}B)`);
    const primaryLang = siteLangs[0] ?? "vi";
    if (!ctx.hasPublic(`video/tutorial.${primaryLang}.vtt`)) {
      failures.push(`${id}: tutorial.mp4 present without primary subtitle video/tutorial.${primaryLang}.vtt`);
    }
    for (const lang of siteLangs.slice(1)) {
      if (!ctx.hasPublic(`video/tutorial.${lang}.vtt`)) {
        warnings.push(`${id}: tutorial.mp4 missing bilingual subtitle video/tutorial.${lang}.vtt`);
      }
    }
    if (!ctx.hasPublic("video/tutorial.chapters.vtt")) warnings.push(`${id}: tutorial.mp4 missing video/tutorial.chapters.vtt`);
    if (!ctx.hasPublic("video/tutorial-poster.jpg")) warnings.push(`${id}: tutorial.mp4 missing video/tutorial-poster.jpg`);
  } else if ((c.template ?? "product-guide") === "product-guide") {
    warnings.push(`${id}: no public/video/tutorial.mp4 recorded yet`);
  }

  // Hosting entry + product manifest agree with the site.
  const entry = LENOVO_SPA_PRODUCTS[c.registryKey];
  if (!entry) failures.push(`${id}: no "${c.registryKey}" in lenovo-spa-products.mjs`);
  else {
    if (entry.productRoot !== rel(site.dir)) failures.push(`${id}: ${c.registryKey}.productRoot = ${entry.productRoot} (expect ${rel(site.dir)})`);
    if (entry.domain !== new URL(c.origin).host) failures.push(`${id}: ${c.registryKey}.domain ${entry.domain} ≠ origin ${c.origin}`);
    if (!entry.staticSite) failures.push(`${id}: ${c.registryKey} must set staticSite: true`);
    // Mounted site: lives under base of a domain whose root is the product app (one server block).
    if (c.mounted) {
      if (entry.mountPath !== c.base) failures.push(`${id}: mounted site needs ${c.registryKey}.mountPath = "${c.base}" (got ${entry.mountPath ?? "none"})`);
      const owner = Object.entries(LENOVO_SPA_PRODUCTS).find(([k, e]) => k !== c.registryKey && e.domain === entry.domain && !e.mountPath);
      if (!owner) failures.push(`${id}: mounted on ${entry.domain} but no registry entry owns that domain root`);
    } else if (entry.mountPath) failures.push(`${id}: ${c.registryKey} has mountPath but site.config.json is not "mounted": true`);
    if (!(entry.build ?? []).join(" ").includes(`build-site.mjs --site ${id}`)) failures.push(`${id}: ${c.registryKey}.build must run engine/build-site.mjs --site ${id}`);
    const manifestFile = path.join(devRoot, entry.manifestRoot ?? "", "tool.manifest.json");
    const m = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, "utf8")) : null;
    if (!m) failures.push(`${id}: ${c.registryKey}.manifestRoot has no tool.manifest.json`);
    else {
      if (m.code !== c.product) failures.push(`${id}: manifest code ${m.code} ≠ product ${c.product}`);
      if (m.site?.registryKey !== c.registryKey) failures.push(`${id}: ${m.code} manifest site.registryKey ≠ ${c.registryKey}`);
      if (m.site?.siteId !== id || m.site?.platform !== "P0008") failures.push(`${id}: ${m.code} manifest site block must say platform "P0008", siteId "${id}"`);
      if (!String(m.urls?.site ?? "").startsWith(c.origin + c.base)) failures.push(`${id}: ${m.code} urls.site should be ${c.origin}${c.base}`);
    }
  }

  // Desktop release.json SSOT + optional live HTTP verification (--verify-live).
  const releaseFile = path.join(site.dir, "content/release.json");
  if (fs.existsSync(releaseFile)) {
    const relJson = JSON.parse(fs.readFileSync(releaseFile, "utf8"));
    for (const rk of ["tag", "url", "size", "sha256"]) {
      if (!relJson[rk]) failures.push(`${id}: content/release.json missing "${rk}"`);
    }
    const relVersion = String(relJson.tag || "").replace(/^v/i, "");
    const installerName = String(relJson.url || "").split("/").pop() || "installer.exe";
    if (relJson.sha256 && !/^[a-f0-9]{64}$/i.test(String(relJson.sha256))) {
      failures.push(`${id}: content/release.json invalid sha256 "${relJson.sha256}"`);
    }
    if (verifyLive) {
      const baseSiteUrl = `${c.origin}${c.base}`;
      const downloadPageUrl = `${baseSiteUrl}download/`;
      const tutorialUrl = hasTutorialVideo ? `${baseSiteUrl}video/tutorial.mp4` : null;
      const localMp4Bytes = hasTutorialVideo ? fs.statSync(tutorialMp4).size : 0;
      liveChecks.push(
        (async () => {
          const dlRes = await checkLiveUrl(downloadPageUrl, { expectText: relVersion });
          if (!dlRes.ok) {
            failures.push(`${id} [live]: ${downloadPageUrl} failed (${dlRes.reason})`);
          } else {
            passes.push(`${id} [live] download page OK (${downloadPageUrl} @ v${relVersion})`);
          }
          if (tutorialUrl) {
            const vidRes = await checkLiveUrl(tutorialUrl, { expectExactBytes: localMp4Bytes });
            if (!vidRes.ok) {
              failures.push(`${id} [live]: ${tutorialUrl} failed (${vidRes.reason})`);
            } else {
              passes.push(`${id} [live] tutorial video OK (${tutorialUrl} · ${(localMp4Bytes / 1048576).toFixed(2)} MB)`);
            }
          }
          if (relJson.url) {
            const instRes = await checkLiveUrl(relJson.url, { expectMinBytes: 1_000_000 });
            if (!instRes.ok) {
              const ghPriv = await checkGhPrivateReleaseAsset(relJson.url);
              if (ghPriv) {
                passes.push(`${id} [live] GitHub Release .exe OK via GH API (${installerName} · ${(ghPriv.size / 1048576).toFixed(1)} MB)`);
              } else {
                failures.push(`${id} [live]: installerUrl ${relJson.url} failed (${instRes.reason})`);
              }
            } else {
              passes.push(`${id} [live] GitHub Release .exe OK (${installerName})`);
            }
          }
          if (relJson.feedUrl) {
            const feedRes = await checkLiveUrl(relJson.feedUrl, { expectText: `version: ${relVersion}` });
            if (!feedRes.ok) {
              const ghPrivFeed = await checkGhPrivateReleaseAsset(relJson.feedUrl);
              if (!ghPrivFeed) {
                failures.push(`${id} [live]: feedUrl ${relJson.feedUrl} failed (${feedRes.reason})`);
              }
            }
          }
        })(),
      );
    }
  } else {
    warnings.push(`${id}: no content/release.json`);
  }

  passes.push(`${id} (${c.registryKey} → ${c.origin}${c.base})`);
}

if (liveChecks.length > 0) {
  await Promise.all(liveChecks);
}

// Section library: every section documented, every marker resolvable, unused ones flagged.
const used = new Set();
for (const t of fs.readdirSync(path.join(platformRoot, "templates"))) {
  const dir = path.join(platformRoot, "templates", t, "pages");
  if (!fs.existsSync(dir)) continue;
  if (!fs.existsSync(path.join(platformRoot, "templates", t, "template.json"))) failures.push(`templates/${t}: template.json missing`);
  const walkT = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return walkT(p);
    if (!e.name.endsWith(".html")) return;
    for (const n of sectionsOf(fs.readFileSync(p, "utf8"))) {
      used.add(n);
      if (!fs.existsSync(path.join(sectionsDir, n, "section.html"))) failures.push(`templates/${t}/${path.relative(dir, p).split(path.sep).join("/")}: unknown section "${n}"`);
    }
  });
  walkT(dir);
}
for (const n of fs.readdirSync(sectionsDir)) {
  if (!fs.existsSync(path.join(sectionsDir, n, "section.html"))) continue;
  if (!fs.existsSync(path.join(sectionsDir, n, "section.json"))) failures.push(`sections/${n}: section.json missing`);
  if (!used.has(n)) warnings.push(`sections/${n}: not used by any template page`);
}
passes.push(`${used.size} sections used by templates`);

// No landing site may build outside the platform.
const platformRel = "Tool/P0008-Landing-Platform";
for (const [key, entry] of Object.entries(LENOVO_SPA_PRODUCTS)) {
  if (!entry.staticSite || key === "P0008") continue;
  if (!String(entry.productRoot).startsWith(`${platformRel}/sites/`)) failures.push(`${key}: staticSite built from ${entry.productRoot} — landings must live in ${platformRel}/sites/<id>`);
}
// Migration debt: product-local landing code (warn only).
for (const d of fs.readdirSync(path.join(devRoot, "Tool"))) {
  for (const sub of ["site", "src/features/landing"]) {
    const p = path.join(devRoot, "Tool", d, sub);
    if (/^P\d{4}-/.test(d) && d !== "P0008-Landing-Platform" && fs.existsSync(p)) warnings.push(`Tool/${d}/${sub}: product-local landing — migrate to ${platformRel}/sites/<id>`);
  }
}

const report = { ok: failures.length === 0, sites: passes, failures, warnings };
if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
else {
  for (const p of passes) console.log(`OK    ${p}`);
  for (const w of warnings) console.log(`WARN  ${w}`);
  for (const f of failures) console.log(`FAIL  ${f}`);
  console.log(`audit-sites: ${report.ok ? "PASS" : "FAIL"}`);
}
process.exit(report.ok ? 0 : 1);
