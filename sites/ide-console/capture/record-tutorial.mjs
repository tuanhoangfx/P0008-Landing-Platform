#!/usr/bin/env node
/**
 * Record the IDE Console (P0010) bilingual narrated walkthrough in a headless P0003
 * agent-pool profile (1920x1080 @ 30fps), narrated by edge-tts (vi-VN-HoaiMyNeural),
 * with burned-in VI/EN glass subtitles, tactile UI click SFX, and sidechain-ducked P0001 BGM.
 *
 *   node Tool/P0008-Landing-Platform/sites/ide-console/capture/record-tutorial.mjs [--base http://127.0.0.1:3010] [--keep]
 *
 * Outputs (sites/ide-console/public/video/):
 *   tutorial.mp4 + tutorial.vi.vtt + tutorial.en.vtt + tutorial.chapters.vtt + tutorial-poster.jpg
 *   <chapter>.mp4 + <chapter>.vi.vtt + <chapter>.en.vtt  (accounts, quota, sessions)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureHiddenConsoleOnWin32 } from "../../../../scripts/lib/ensure-hidden-console.mjs";
import { acquireWorkerSingletonGuard } from "../../../../scripts/lib/worker-singleton-guard.mjs";
import { openStealthPlaywrightPage } from "../../../../scripts/lib/stealth-playwright-page.mjs";
import { recordingCtx, ensureOverlay } from "../../../engine/recorder/overlay.mjs";
import {
  ttsAuto,
  parseSrt,
  writeVtt,
  writeSrt,
  startScreencast,
  framesToVideo,
  ffmpeg,
  probeDuration,
  mixVideoWithBgmAndClicks,
  DEFAULT_BGM_P0001,
} from "../../../engine/recorder/media.mjs";

ensureHiddenConsoleOnWin32();
const guard = acquireWorkerSingletonGuard("p0010-record-tutorial", { maxRuntimeMs: 10 * 60_000 });
process.on("exit", () => guard?.release?.());

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(__dirname, "..");
const TMP = path.join(SITE, ".record-tmp");
const OUT = path.join(SITE, "public", "video");
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const BASE = arg("--base", "http://127.0.0.1:3010");
const HOST_HEALTH = "http://127.0.0.1:6012/api/health";
const W = 1920;
const H = 1080;
const FPS = 30;
const AUDIO_LEAD = 0.22;

const t0 = Date.now();
const log = (...m) => console.log(`[p0010-record +${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const d of [TMP, OUT]) fs.mkdirSync(d, { recursive: true });

const healthRes = await fetch(HOST_HEALTH).catch(() => null);
if (!healthRes?.ok) {
  throw new Error("P0010 Host :6012 not reachable — run `node Tool/P0010-IDE-Console/scripts/ensure-dev.cjs` first.");
}

const narration = JSON.parse(fs.readFileSync(path.join(SITE, "content/narration.json"), "utf8"));
const chapters = JSON.parse(fs.readFileSync(path.join(SITE, "content/chapters.json"), "utf8")).sort((a, b) => a.order - b.order);
const steps = JSON.parse(fs.readFileSync(path.join(SITE, "content/steps.json"), "utf8")).sort((a, b) => a.order - b.order);

const caption = (text) =>
  Object.entries(narration.captionFix ?? {}).reduce((s, [from, to]) => s.replace(new RegExp(from, "gi"), to), text);

/* ------------------------------------------------------------ 1. Synthesize TTS first (cached, fast-fail) */
const voice = { voice: narration.voice, rate: narration.rate };
const ttsDir = path.join(TMP, "tts");
const say = async (key, text, en = "") => ({
  ...(await ttsAuto(text, ttsDir, { ...voice, key, languageCode: "vi", speed: 1.12, tempo: 1.12 })),
  text,
  en,
});

const audio = {
  intro: await say("intro", narration.intro.say, narration.intro.en),
  outro: await say("outro", narration.outro.say, narration.outro.en),
  chapter: {},
  scene: {},
};
for (const c of chapters) {
  const chN = narration.chapters[c.id];
  if (chN) audio.chapter[c.id] = await say(`ch-${c.id}`, chN.say, chN.en || c.summary_en || "");
}
for (const s of steps) {
  const n = narration.scenes[s.id];
  if (!n) throw new Error(`narration.json missing scene "${s.id}"`);
  audio.scene[s.id] = await say(`sc-${s.id}`, n.say, n.en || s.title_en || "");
}
log(`narration ready: ${Object.keys(audio.scene).length} scenes`);

/* ------------------------------------------------------------ 2. Privacy mask init script */
const PRIVACY_INIT_SCRIPT = () => {
  const CSS = `
    *, *::before, *::after { caret-color: transparent !important; }
    vite-error-overlay { display: none !important; }
    .hub-toast-viewport, [data-sonner-toaster] { display: none !important; }
  `;
  const map = new Map();
  const emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const sanitize = (m) => {
    if (/^dev\d+@workspace\.dev$/i.test(m) || m.endsWith("@codex.local")) return m;
    const k = m.toLowerCase();
    if (!map.has(k)) {
      const idx = String(map.size + 1).padStart(2, "0");
      map.set(k, `dev${idx}@workspace.dev`);
    }
    return map.get(k);
  };
  const fixStr = (s) => (s ? s.replace(emailRe, sanitize) : s);
  const sweep = (root) => {
    if (!root) return;
    if (root.nodeType === 3) {
      const next = fixStr(root.nodeValue);
      if (next !== root.nodeValue) root.nodeValue = next;
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.id === "__vl-overlay") return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const next = fixStr(n.nodeValue);
      if (next !== n.nodeValue) n.nodeValue = next;
    }
    if (root.querySelectorAll) {
      for (const el of root.querySelectorAll("[title],[aria-label]")) {
        for (const attr of ["title", "aria-label"]) {
          const v = el.getAttribute(attr);
          if (v) {
            const nv = fixStr(v);
            if (nv !== v) el.setAttribute(attr, nv);
          }
        }
      }
    }
  };
  const install = () => {
    if (!document.getElementById("__cap_css") && document.head) {
      const st = document.createElement("style");
      st.id = "__cap_css";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    sweep(document.body);
    if (!window.__privacyObs && document.documentElement) {
      const obs = new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.type === "characterData") sweep(m.target);
          else if (m.type === "childList") m.addedNodes.forEach((nd) => sweep(nd));
        }
      });
      obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
      window.__privacyObs = obs;
    }
  };
  window.__sweepPrivacy = install;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", install, { once: true });
  } else {
    install();
  }
};

/* ------------------------------------------------------------ 3. Scene definitions */
const scenes = [
  {
    id: "accounts-overview",
    chapter: "accounts",
    async run(ctx) {
      const autoBtn = ctx.page.locator("button").filter({ hasText: /Auto-Switch|Switch Best|Probe/i }).first();
      if (await autoBtn.count()) {
        await ctx.moveTo(autoBtn);
        await sleep(500);
      }
      const firstRow = ctx.page.locator("table tbody tr").first();
      await ctx.moveTo(firstRow);
      await ctx.focus("table", "#a78bfa");
      await sleep(900);
      await ctx.focus(null);
    },
  },
  {
    id: "account-detail-modal",
    chapter: "accounts",
    async run(ctx) {
      const firstRow = ctx.page.locator("table tbody tr").first();
      await ctx.click(firstRow, { after: 650 });
      const dlg = ctx.page.locator('[role="dialog"]').first();
      if (!(await dlg.count())) {
        const detailBtn = ctx.page.locator("button").filter({ hasText: /detail/i }).first();
        if (await detailBtn.count()) await ctx.click(detailBtn, { after: 650 });
      }
      if (await dlg.count()) {
        await ctx.focus(dlg, "#a78bfa");
        await sleep(1100);
        await ctx.focus(null);
      }
    },
    async after(ctx) {
      await ctx.page.keyboard.press("Escape").catch(() => {});
      await sleep(400);
    },
  },
  {
    id: "stealth-enroll-dialog",
    chapter: "accounts",
    async run(ctx) {
      const enrollBtn = ctx.page.locator("button").filter({ hasText: /Stealth Enroll/i }).first();
      await ctx.click(enrollBtn, { after: 550 });
      const inp = ctx.page.locator('[role="dialog"] input').first();
      if (await inp.count()) {
        await ctx.type(inp, "codex:0028", { delay: 45 });
        await ctx.focus('[role="dialog"]', "#a78bfa");
        await sleep(900);
        await ctx.focus(null);
      }
    },
    async after(ctx) {
      await ctx.page.keyboard.press("Escape").catch(() => {});
      await sleep(400);
    },
  },
  {
    id: "quota-workspace",
    chapter: "quota",
    async run(ctx) {
      await ctx.clickSidebar("Quota");
      const wakeupBtn = ctx.page.locator("button").filter({ hasText: /Wakeup|Probe/i }).first();
      if (await wakeupBtn.count()) {
        await ctx.moveTo(wakeupBtn);
        await sleep(500);
      }
      await ctx.focus("table", "#38bdf8");
      await sleep(950);
      await ctx.focus(null);
    },
  },
  {
    id: "sessions-workspace",
    chapter: "sessions",
    async run(ctx) {
      await ctx.clickSidebar("Sessions");
      const firstRow = ctx.page.locator("table tbody tr").first();
      if (await firstRow.count()) {
        await ctx.moveTo(firstRow);
        await sleep(500);
      }
      await ctx.focus("table", "#34d399");
      await sleep(950);
      await ctx.focus(null);
    },
  },
  {
    id: "upstream-gate",
    chapter: "sessions",
    async run(ctx) {
      await ctx.clickSidebar("Upstream");
      const firstRow = ctx.page.locator("table tbody tr").first();
      if (await firstRow.count()) {
        await ctx.moveTo(firstRow);
        await sleep(500);
      }
      await ctx.focus("table", "#34d399");
      await sleep(950);
      await ctx.focus(null);
    },
  },
];

/* ------------------------------------------------------------ 4. Record in headless Stealth agent pool */
process.env.STEALTH_AGENT_KEY ||= "p0010-guide-record";
const { page, close, profile, browser } = await openStealthPlaywrightPage({ viewport: { width: W, height: H } });
log(`stealth profile ${profile}`);

const marks = [];
let rec;
try {
  await page.addInitScript(PRIVACY_INIT_SCRIPT);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await browser?.newBrowserCDPSession?.().then((b) => b.send("Browser.setDownloadBehavior", { behavior: "deny" })).catch(() => {});
  page.on("dialog", (d) => d.dismiss().catch(() => {}));

  const cursor = recordingCtx(page);
  let activeSeg = null;
  let lastAct = 0;

  const ctx = {
    page,
    moveTo: (t) => cursor.moveTo(t).catch(() => {}),
    focus: (t, c) => cursor.focus(t, c).catch(() => {}),
    async click(target, opts = {}) {
      await cursor.moveTo(target).catch(() => {});
      if (rec && activeSeg) activeSeg.clicks.push(Math.max(0.02, rec.now() - activeSeg.start));
      await page.evaluate(() => window.__vl?.click()).catch(() => {});
      const loc = typeof target === "string" ? page.locator(target).first() : target;
      await loc.click({ timeout: 8000 }).catch(() => {});
      await sleep(opts.after ?? 500);
      await page.evaluate(() => window.__sweepPrivacy?.()).catch(() => {});
      await ensureOverlay(page).catch(() => {});
      lastAct = rec?.now() ?? 0;
    },
    async type(target, text, { delay = 42 } = {}) {
      await ctx.click(target, { after: 200 });
      const loc = typeof target === "string" ? page.locator(target).first() : target;
      await loc.fill("").catch(() => {});
      await loc.pressSequentially(text, { delay }).catch(() => {});
      await sleep(350);
      lastAct = rec?.now() ?? 0;
    },
    async clickSidebar(label) {
      const navBtn = page.locator("aside button, aside a, nav button").filter({ hasText: new RegExp(label, "i") }).first();
      await ctx.click(navBtn, { after: 750 });
    },
  };

  await page.goto(BASE, { waitUntil: "networkidle", timeout: 30_000 });
  await page.waitForFunction(() => document.querySelectorAll("table tbody tr").length > 3, null, { timeout: 20_000 });
  await page.evaluate(() => window.__sweepPrivacy?.());
  await ensureOverlay(page);
  await cursor.card(true, narration.intro);
  await sleep(900);

  rec = await startScreencast(page, path.join(TMP, "frames"), { width: W, height: H });

  const segment = async (kind, id, a, body) => {
    const m = { kind, id, a, start: rec.now(), clicks: [] };
    activeSeg = m;
    lastAct = m.start;
    await body?.();
    const minEnd = m.start + a.duration + AUDIO_LEAD + 0.55;
    if (rec.now() < minEnd) await sleep((minEnd - rec.now()) * 1000);
    m.lastAct = Math.max(lastAct, m.start);
    m.end = rec.now();
    marks.push(m);
    activeSeg = null;
    log(`  ${kind} ${id}: ${(m.end - m.start).toFixed(1)}s (voice ${a.duration.toFixed(1)}s, clicks ${m.clicks.length})`);
  };

  await segment("intro", "intro", audio.intro);
  await cursor.card(false);
  await sleep(450);

  for (const ch of chapters) {
    const chScenes = scenes.filter((s) => s.chapter === ch.id);
    if (!chScenes.length) continue;
    await cursor.card(true, { kicker: ch.kicker_vi, title: ch.title_vi, sub: ch.summary_vi, color: ch.color });
    await segment("chapter", ch.id, audio.chapter[ch.id], async () => sleep(350));
    await cursor.card(false);
    await sleep(500);

    let k = 0;
    for (const sc of chScenes) {
      k += 1;
      const n = narration.scenes[sc.id];
      await segment("scene", sc.id, audio.scene[sc.id], async () => {
        await cursor.label(true, { n: `0${ch.order + 1}.${k}`, text: n.label, color: ch.color });
        await cursor.sub(true, { text: n.vi, en: n.en });
        await sleep(350);
        await sc.run(ctx);
      });
      if (sc.after) await sc.after(ctx);
      await cursor.sub(false).catch(() => {});
      await cursor.label(false).catch(() => {});
    }
  }

  await cursor.card(true, narration.outro);
  await segment("outro", "outro", audio.outro, async () => sleep(350));
  await sleep(500);
} finally {
  var raw = rec ? await rec.stop() : null;
  await close().catch(() => {});
}

/* ------------------------------------------------------------ 5. Post-process: raw -> synced clips -> BGM + Click SFX */
const rawMp4 = path.join(TMP, "raw.mp4");
framesToVideo(raw, rawMp4, { fps: FPS, width: W, height: H });
log(`raw ${probeDuration(rawMp4).toFixed(1)}s · ${raw.frames.length} frames`);

const clipsDir = path.join(TMP, "clips");
fs.rmSync(clipsDir, { recursive: true, force: true });
fs.mkdirSync(clipsDir, { recursive: true });

const clips = marks.map((m, i) => {
  const need = m.a.duration + AUDIO_LEAD + 0.55;
  const rawDur = Math.max(0.4, m.end - m.start);
  const pad = Math.max(0, need - rawDur);
  const total = Math.max(rawDur, need);
  const file = path.join(clipsDir, `${String(i).padStart(2, "0")}-${m.id}.mp4`);
  const filter = `[0:v]trim=start=0:end=${rawDur.toFixed(3)},setpts=PTS-STARTPTS,fps=${FPS},tpad=stop_mode=clone:stop_duration=${pad.toFixed(3)}[v];[1:a]aresample=48000,adelay=${Math.round(AUDIO_LEAD * 1000)}:all=1,apad,atrim=0:${total.toFixed(3)}[au]`;
  ffmpeg(
    [
      "-ss", m.start.toFixed(3),
      "-t", (rawDur + 0.05).toFixed(3),
      "-i", rawMp4,
      "-i", m.a.mp3,
      "-filter_complex", filter,
      "-map", "[v]",
      "-map", "[au]",
      "-t", total.toFixed(3),
      "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(FPS),
      "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-ar", "48000",
      file,
    ],
    `clip ${m.id}`,
  );
  const dur = probeDuration(file);
  return {
    ...m,
    file,
    dur,
    cuesVi: parseSrt(m.a.srt).map((c) => ({ ...c, text: caption(c.text) })),
    enText: m.a.en || "",
  };
});

function assemble(list, name, { chaptersVtt = false } = {}) {
  const listFile = path.join(TMP, `${name}.concat.txt`);
  fs.writeFileSync(listFile, list.map((c) => `file '${c.file.replace(/\\/g, "/")}'`).join("\n"));
  const voiceOnlyMp4 = path.join(TMP, `${name}.voice.mp4`);
  const out = path.join(OUT, `${name}.mp4`);
  ffmpeg(["-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", "-movflags", "+faststart", voiceOnlyMp4], `concat ${name}`);

  let at = 0;
  const cuesVi = [];
  const cuesEn = [];
  const chapterCues = [];
  const clickOffsetsSec = [];

  for (const c of list) {
    for (const q of c.cuesVi) {
      cuesVi.push({ start: at + AUDIO_LEAD + q.start, end: Math.min(at + c.dur, at + AUDIO_LEAD + q.end), text: q.text });
    }
    if (c.enText) {
      cuesEn.push({ start: at + AUDIO_LEAD, end: Math.max(at + AUDIO_LEAD + 0.6, at + c.dur - 0.2), text: c.enText });
    }
    for (const relClick of c.clicks ?? []) {
      if (relClick >= 0 && relClick <= c.dur) clickOffsetsSec.push(at + relClick);
    }
    if (c.kind === "intro") chapterCues.push({ start: at, text: "Giới thiệu" });
    if (c.kind === "chapter") chapterCues.push({ start: at, text: chapters.find((x) => x.id === c.id)?.title_vi ?? c.id });
    if (c.kind === "outro") chapterCues.push({ start: at, text: "Tải về" });
    at += c.dur;
  }

  mixVideoWithBgmAndClicks({
    videoWithVoicePath: voiceOnlyMp4,
    outMp4Path: out,
    bgmAudioPath: DEFAULT_BGM_P0001,
    clickOffsetsSec,
    totalDurationSec: at,
    bgmVolume: 0.22,
    workDir: TMP,
  });

  writeVtt(path.join(OUT, `${name}.vi.vtt`), cuesVi);
  writeVtt(path.join(OUT, `${name}.en.vtt`), cuesEn);
  if (name === "tutorial") writeSrt(path.join(OUT, `${name}.vi.srt`), cuesVi);
  if (chaptersVtt) {
    writeVtt(
      path.join(OUT, `${name}.chapters.vtt`),
      chapterCues.map((c, i) => ({ ...c, end: chapterCues[i + 1]?.start ?? at })),
    );
  }
  const size = (fs.statSync(out).size / 1024 / 1024).toFixed(2);
  log(`OK ${path.relative(SITE, out)} ${at.toFixed(1)}s · ${size} MB · ${clickOffsetsSec.length} clicks`);
  return { out, duration: at, chapters: chapterCues };
}

const full = assemble(clips, "tutorial", { chaptersVtt: true });
const perChapter = {};
for (const ch of chapters) {
  const own = clips.filter(
    (c) => (c.kind === "chapter" && c.id === ch.id) || (c.kind === "scene" && scenes.find((s) => s.id === c.id)?.chapter === ch.id),
  );
  if (own.length > 1) perChapter[ch.id] = assemble(own, ch.id);
}

const posterClip = clips.find((c) => c.id === "accounts-overview") ?? clips[1] ?? clips[0];
if (posterClip) {
  ffmpeg(["-sseof", "-1.2", "-i", posterClip.file, "-frames:v", "1", "-q:v", "3", path.join(OUT, "tutorial-poster.jpg")], "poster");
}

fs.writeFileSync(
  path.join(OUT, "tutorial.json"),
  JSON.stringify(
    {
      at: new Date().toISOString(),
      duration: +full.duration.toFixed(2),
      chapters: full.chapters,
      perChapter: Object.fromEntries(Object.entries(perChapter).map(([k, v]) => [k, +v.duration.toFixed(2)])),
      segments: clips.map((c) => ({ kind: c.kind, id: c.id, dur: +c.dur.toFixed(2), clicks: c.clicks.length })),
    },
    null,
    2,
  ),
);

if (!args.includes("--keep")) fs.rmSync(TMP, { recursive: true, force: true });
log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
