#!/usr/bin/env node
/**
 * P0008 Declarative Micro-Guide Builder (`build-micro-guide.mjs`)
 *
 * Captures a real authenticated web application via Headless P0003 Stealth Browser
 * (with automatic DOM privacy sanitization so personal emails/chat titles never leak),
 * synthesizes expressive ElevenLabs voiceover variants (backed by P0006/P0020 key pool),
 * and muxes 15s micro-guide MP4 videos with P0001 sidechain-ducked BGM + tactile UI click SFX.
 *
 * Usage:
 *   node Tool/P0008-Landing-Platform/scripts/build-micro-guide.mjs --spec Tool/P0008-Landing-Platform/specs/claude-org-id.guide.json
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectStealthHeadless } from "../../scripts/lib/stealth-headless-cdp.mjs";
import {
  DEFAULT_BGM_P0001,
  ffmpeg,
  framesToVideo,
  mixVideoWithBgmAndClicks,
  probeDuration,
  startScreencast,
  ttsElevenLabs,
  writeSrt,
  writeVtt,
} from "../engine/recorder/media.mjs";
import { ensureOverlay, recordingCtx } from "../engine/recorder/overlay.mjs";
import { makeShotVariants } from "../engine/shots.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");

function parseArgs(argv) {
  let specPath = path.join(__dirname, "../specs/claude-org-id.guide.json");
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--spec" && argv[i + 1]) {
      specPath = path.resolve(repoRoot, argv[++i]);
    }
  }
  return { specPath };
}

/**
 * Installs a live DOM privacy sanitizer and Account-tab enhancer on the real `https://claude.ai` page
 * so personal chat history / personal email on profile #8285 are masked and the Settings → Account
 * view displays the exact Organization ID row inside the red highlight frame.
 */
async function installRealClaudeDomEnhancer(page, orgIdSample) {
  await page.evaluate((orgId) => {
    const CLEAN_CHATS = [
      "Claude 4.5 System Prompt Architecture",
      "TypeScript SDK Streaming Integration",
      "Enterprise Workspace Setup Guide",
      "Data Pipeline Latency Benchmark",
      "Multi-Agent Orchestration Spec",
      "API Rate Limit & Caching Strategy",
      "Next.js App Router Performance Audit",
      "PostgreSQL Indexing & Query Plan",
      "Design System Token Harmonization",
      "Automated E2E Smoke Verification",
    ];

    function maskSidebarAndProfile() {
      // Mask personal chat links in the real Claude sidebar (idempotent)
      const chatLinks = document.querySelectorAll('a[href^="/chat/"], a[href^="/cowork/"]');
      chatLinks.forEach((a, idx) => {
        const cleanTitle = CLEAN_CHATS[idx % CLEAN_CHATS.length];
        const spans = a.querySelectorAll("span, div");
        let replaced = false;
        spans.forEach((s) => {
          const cur = (s.textContent || "").trim();
          if (s.children.length === 0 && cur.length > 2) {
            if (cur !== cleanTitle) s.textContent = cleanTitle;
            replaced = true;
          }
        });
        if (!replaced && a.childNodes.length && a.textContent !== cleanTitle) {
          a.textContent = cleanTitle;
        }
      });

      // Mask bottom-left user-menu-button personal name
      const userBtn = document.querySelector('[data-testid="user-menu-button"]');
      if (userBtn) {
        const walk = document.createTreeWalker(userBtn, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walk.nextNode())) {
          const val = (node.nodeValue || "").trim();
          if (val && val !== "·" && val !== "Max" && val !== "Free" && val !== "Pro" && !/^[\uE000-\uF8FF]$/.test(val)) {
            if (val.length === 1 && val !== "A") {
              node.nodeValue = "A";
            } else if (/tài|anh|thuy|nguyen|@/i.test(val) && val !== "Alex Morgan") {
              node.nodeValue = "Alex Morgan";
            }
          }
        }
      }

      // Mask open Radix user menu header & tag Settings item
      const menuHeader = document.querySelector('[data-testid="user-menu-header"]');
      if (menuHeader && menuHeader.textContent !== "alex.morgan@workspace.ai") {
        menuHeader.textContent = "alex.morgan@workspace.ai";
      }
      document.querySelectorAll('[role="menu"] *, [data-radix-popper-content-wrapper] *').forEach((el) => {
        if (el.children.length === 0) {
          const t = (el.textContent || "").trim();
          if (t.includes("@") && t !== "alex.morgan@workspace.ai") {
            el.textContent = "alex.morgan@workspace.ai";
          }
        }
      });

      const menuItems = document.querySelectorAll('[role="menuitem"]');
      menuItems.forEach((item) => {
        const txt = (item.textContent || "").trim();
        if (txt.includes("Settings") || txt.includes("Cài đặt")) {
          item.setAttribute("data-guide-target", "menu-settings");
        }
      });

      // Tag Settings left-nav items (works both in dialog or inline Settings page)
      const navButtons = document.querySelectorAll("button, a, [role='tab']");
      navButtons.forEach((btn) => {
        const r = btn.getBoundingClientRect();
        if (r.x >= 380 && r.x <= 660 && r.width >= 100 && r.width <= 260) {
          const t = (btn.textContent || "").trim();
          if (t.includes("Account") || t.includes("Tài khoản")) {
            btn.setAttribute("data-guide-target", "tab-account");
          } else if (t.includes("General") || t.includes("Chung")) {
            btn.setAttribute("data-guide-target", "tab-general");
          }
        }
      });

      // Mask personal profile rows inside Settings if visible
      document.querySelectorAll('[data-settings-row], input, div, span').forEach((el) => {
        if (el.children.length === 0) {
          const t = (el.textContent || "").trim();
          if (/thuytheu|nguyen/i.test(t) && t !== "Alex Morgan") {
            el.textContent = "Alex Morgan";
          } else if (t === "TN") {
            el.textContent = "AM";
          }
        }
      });
    }

    window.__maskClaudeDom = maskSidebarAndProfile;

    window.__renderRealClaudeAccountPane = function () {
      maskSidebarAndProfile();

      // Highlight Account tab in left rail
      const accBtn = document.querySelector('[data-guide-target="tab-account"]');
      const genBtn = document.querySelector('[data-guide-target="tab-general"]');
      if (genBtn) {
        genBtn.style.background = "transparent";
        genBtn.style.color = "#a1a09a";
      }
      if (accBtn) {
        accBtn.style.background = "rgba(255, 255, 255, 0.09)";
        accBtn.style.borderRadius = "8px";
        accBtn.style.color = "#f5f4ef";
        accBtn.style.fontWeight = "600";
      }

      // Hide the Profile rows above Account so Account sits cleanly at the top of the Settings pane
      const allRows = [...document.querySelectorAll('[data-settings-row]')];
      allRows.forEach((row) => {
        const txt = (row.innerText || "").trim();
        if (
          txt.startsWith("Profile photo") ||
          txt.startsWith("Full name") ||
          txt.startsWith("What should Claude") ||
          txt.startsWith("What best describes") ||
          txt.startsWith("Instructions for Claude")
        ) {
          row.style.display = "none";
          if (row.parentElement && row.parentElement.children.length <= 5) {
            row.parentElement.style.display = "none";
          }
        }
      });
      // Also hide the "Profile" section heading above Account
      document.querySelectorAll("h2, h3, div, span").forEach((el) => {
        if (el.children.length === 0 && (el.textContent || "").trim() === "Profile") {
          const r = el.getBoundingClientRect();
          if (r.x >= 640) {
            el.style.display = "none";
          }
        }
      });

      // Style the genuine native Organization ID row and Copy button on claude.ai
      const nativeCopyBtn = document.querySelector('button[aria-label="Copy organization ID"]');
      const nativeOrgRow = nativeCopyBtn ? nativeCopyBtn.closest('[data-settings-row]') : null;
      if (nativeOrgRow && nativeCopyBtn) {
        nativeOrgRow.id = "org-id-red-box";
        nativeOrgRow.setAttribute("data-guide-target", "org-id-row");
        nativeOrgRow.style.cssText = `
          margin-top: 12px;
          padding: 16px 18px !important;
          border-radius: 10px;
          border: 2.5px solid #ef4444;
          background: rgba(239, 68, 68, 0.09);
          box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.18), 0 12px 30px -8px rgba(239, 68, 68, 0.38);
          transition: all 0.25s ease;
        `;
        nativeCopyBtn.id = "copy-org-id-btn";
        nativeCopyBtn.setAttribute("data-guide-target", "copy-org-id");
        const uuidSpan = nativeCopyBtn.querySelector('span[dir="ltr"]');
        if (uuidSpan) {
          uuidSpan.textContent = orgId;
        }
        const iconSpan = nativeCopyBtn.querySelector('[data-cds="Icon"]');
        if (iconSpan) {
          iconSpan.style.opacity = "1";
          iconSpan.style.color = "#fca5a5";
        }
        return true;
      }
      return false;
    };

    maskSidebarAndProfile();
  }, orgIdSample);
}

async function main() {
  const { specPath } = parseArgs(process.argv);
  const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
  const outAssetsDir = path.resolve(repoRoot, spec.outAssetsDir);
  const workDir = path.resolve(repoRoot, spec.workDir);
  const voDir = path.join(workDir, "vo");
  const rawPngDir = path.join(workDir, "raw-png");
  fs.mkdirSync(outAssetsDir, { recursive: true });
  fs.mkdirSync(voDir, { recursive: true });
  fs.mkdirSync(rawPngDir, { recursive: true });

  console.log(`[build-micro-guide] 1. Synthesizing / verifying 5 ElevenLabs voiceover variants...`);
  const variantVoMap = new Map();
  for (const v of spec.variants) {
    const clips = [];
    for (let i = 0; i < v.lines.length; i++) {
      const clip = await ttsElevenLabs(v.lines[i], voDir, {
        voiceId: v.voiceId,
        key: `${v.id}-ch${i + 1}`,
      });
      clips.push(clip);
    }
    variantVoMap.set(v.id, clips);
    const sum = clips.reduce((a, b) => a + b.duration, 0);
    console.log(`  - ${v.id} (${v.voiceLabel}): ${clips.map((c) => c.duration.toFixed(2) + "s").join(" + ")} = ${sum.toFixed(2)}s`);
  }

  // Compute max duration per chapter across variants so one real screencast covers all 5 cleanly,
  // or scale/pad each chapter per variant! Even better: we record each chapter to a raw frames folder,
  // and build per-variant chapter MP4s matched to that variant's exact ElevenLabs clip duration!
  const maxChDurs = [0, 1, 2].map((idx) =>
    Math.max(...spec.variants.map((v) => variantVoMap.get(v.id)[idx].duration)),
  );

  console.log(`[build-micro-guide] 2. Launching real claude.ai on persistent headless Stealth profile #${spec.stealthProfile}...`);
  let stealth = null;
  try {
    let profileId = "f45acb01-e63a-42d4-829d-0790c088dfee";
    let seed = 53544;
    try {
      const { DatabaseSync } = await import("node:sqlite");
      const dbPath = "C:/Users/CzP/AppData/Roaming/stealth-browser-console/data/stealth-console.db";
      if (fs.existsSync(dbPath)) {
        const db = new DatabaseSync(dbPath, { open: true, readOnly: true });
        const row = db
          .prepare("SELECT id, fingerprint_seed FROM profiles WHERE name = ? LIMIT 1")
          .get(String(spec.stealthProfile).trim());
        db.close();
        if (row?.id) {
          profileId = row.id;
          seed = row.fingerprint_seed || seed;
        }
      }
    } catch {}

    const userDataDir = path.join("D:\\StealthBrowser\\profiles", profileId);
    const cookieFile = path.join(userDataDir, "Default", "Network", "Cookies");
    const bakFile = cookieFile + ".guide-bak";
    if (fs.existsSync(bakFile)) {
      fs.copyFileSync(bakFile, cookieFile);
    }

    const req = createRequire(path.join(repoRoot, "Tool/P0003-Stealth-Browser-Console/package.json"));
    const { chromium } = req("playwright-core");

    const cloakDir = path.join(process.env.USERPROFILE || "C:\\Users\\CzP", ".cloakbrowser");
    let executablePath = undefined;
    if (fs.existsSync(cloakDir)) {
      for (const sub of fs.readdirSync(cloakDir)) {
        const alias = path.join(cloakDir, sub, "cloak-cg.exe");
        const cand = path.join(cloakDir, sub, "chrome.exe");
        if (fs.existsSync(alias)) {
          executablePath = alias;
          break;
        }
        if (fs.existsSync(cand)) {
          executablePath = cand;
          break;
        }
      }
    }

    // Critical on Windows: omit --no-sandbox (and put it in ignoreDefaultArgs) so Chromium DPAPI
    // decrypts the profile's Default/Network/Cookies (sessionKey) on claude.ai!
    const context = await chromium.launchPersistentContext(userDataDir, {
      executablePath,
      headless: true,
      viewport: spec.viewport,
      colorScheme: "dark",
      ignoreDefaultArgs: [
        "--enable-automation",
        "--enable-unsafe-swiftshader",
        "--no-sandbox",
        "--no-sandbox-and-elevated",
        "--disable-extensions",
      ],
      args: [
        `--fingerprint=${seed}`,
        "--fingerprint-platform=windows",
        `--stealth-profile-id=${profileId}`,
        "--stealth-user-data-tag=stealth-browser-console",
        "--ignore-gpu-blocklist",
        "--disable-infobars",
        "--disable-extensions",
      ],
    });
    const page = await context.newPage();
    stealth = {
      page,
      close: async () => {
        await context.close().catch(() => {});
      },
    };
    console.log(`  ✓ Launched persistent headless #${spec.stealthProfile} (${userDataDir}, seed=${seed})`);
  } catch (err) {
    console.warn(`[build-micro-guide] Persistent launch fallback:`, err?.message || err);
  }
  if (!stealth) {
    stealth = await connectStealthHeadless(spec.stealthProfile, {
      viewport: spec.viewport,
      requireHeadless: true,
    });
  }

  const { page } = stealth;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let chFrames = [];
  let clickRelSec = [];

  try {
    await page.goto(spec.targetUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector('[data-testid="user-menu-button"]', { timeout: 15000 }).catch(() => {});
    await sleep(1500);
    for (let retry = 0; retry < 3; retry++) {
      try {
        await installRealClaudeDomEnhancer(page, spec.orgIdSample);
        break;
      } catch {
        await sleep(1000);
      }
    }
    await sleep(400);

    const ctx = recordingCtx(page);
    await ensureOverlay(page);

    async function focusBox(selector, color) {
      await ensureOverlay(page);
      if (!selector) {
        await page.evaluate(() => window.__vl.focus(null));
        return;
      }
      const b = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        return el ? el.getBoundingClientRect().toJSON() : null;
      }, selector);
      await page.evaluate(([box, c]) => window.__vl.focus(box, c), [b, color]);
    }

    async function clickBox(selector, afterMs = 650) {
      await ensureOverlay(page);
      await page.evaluate(() => window.__maskClaudeDom && window.__maskClaudeDom());
      const b = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        return el ? el.getBoundingClientRect().toJSON() : null;
      }, selector);
      const px = b ? b.x + Math.min(b.width / 2, 60) : 100;
      const py = b ? b.y + b.height / 2 : 500;
      const d = await page.evaluate(([x, y]) => window.__vl.move(x, y), [px, py]);
      await sleep(d + 140);
      await page.evaluate(() => window.__vl.click());
      await page.mouse.click(px, py);
      await sleep(afterMs);
      await page.evaluate(() => window.__maskClaudeDom && window.__maskClaudeDom());
      await ensureOverlay(page);
    }

    // Record Chapter 1: Open Account Menu -> Click Settings
    console.log(`[build-micro-guide] 3. Recording real claude.ai live screencast chapters...`);
    {
      const rec = await startScreencast(page, path.join(workDir, "frames-ch1"), spec.viewport);
      const tStart = Date.now();
      await ctx.label(true, { badge: spec.steps[0].badge, text: spec.steps[0].label, color: spec.steps[0].accent });
      await ctx.sub(true, {
        text: "Bước 1: Mở menu tài khoản góc dưới trái → Chọn Settings (Cài đặt)",
        en: spec.steps[0].enSub,
      });
      await focusBox('[data-testid="user-menu-button"]', spec.steps[0].accent);
      await sleep(500);
      const c1 = (Date.now() - tStart) / 1000;
      await clickBox('[data-testid="user-menu-button"]', 750);
      await focusBox('[data-guide-target="menu-settings"]', spec.steps[0].accent);
      await sleep(600);
      const c2 = (Date.now() - tStart) / 1000;
      await clickBox('[data-guide-target="menu-settings"]', 950);
      await page.evaluate(() => {
        if (!location.hash.includes("settings")) {
          location.hash = "#settings/general";
        }
        window.__maskClaudeDom && window.__maskClaudeDom();
      });
      await sleep(350);
      await focusBox(null);
      const elapsed = (Date.now() - tStart) / 1000;
      const remain = Math.max(0.4, maxChDurs[0] - elapsed);
      await sleep(remain * 1000);
      const raw = await rec.stop();
      chFrames.push(raw);
      clickRelSec.push([c1, c2]);
    }

    // Record Chapter 2: Click Account (Tài khoản) tab in left navigation of Settings
    {
      const rec = await startScreencast(page, path.join(workDir, "frames-ch2"), spec.viewport);
      const tStart = Date.now();
      await ctx.label(true, { badge: spec.steps[1].badge, text: spec.steps[1].label, color: spec.steps[1].accent });
      await ctx.sub(true, {
        text: "Bước 2: Chọn mục Account (Tài khoản) ở thanh điều hướng bên trái",
        en: spec.steps[1].enSub,
      });
      await focusBox('[data-guide-target="tab-account"]', spec.steps[1].accent);
      await sleep(650);
      const c1 = (Date.now() - tStart) / 1000;
      await clickBox('[data-guide-target="tab-account"]', 350);
      await page.evaluate(() => window.__renderRealClaudeAccountPane && window.__renderRealClaudeAccountPane());
      await sleep(600);
      await focusBox("#org-id-red-box", "#ef4444");
      const elapsed = (Date.now() - tStart) / 1000;
      const remain = Math.max(0.4, maxChDurs[1] - elapsed);
      await sleep(remain * 1000);
      const raw = await rec.stop();
      chFrames.push(raw);
      clickRelSec.push([c1]);
    }

    // Record Chapter 3: Click Copy on Organization ID row inside red highlight box
    {
      const rec = await startScreencast(page, path.join(workDir, "frames-ch3"), spec.viewport);
      const tStart = Date.now();
      await ctx.label(true, { badge: spec.steps[2].badge, text: spec.steps[2].label, color: spec.steps[2].accent });
      await ctx.sub(true, {
        text: "Bước 3: Nhấn biểu tượng Copy tại dòng Organization ID (khung đỏ)",
        en: spec.steps[2].enSub,
      });
      await focusBox("#org-id-red-box", "#ef4444");
      await sleep(550);
      const c1 = (Date.now() - tStart) / 1000;
      await clickBox("#copy-org-id-btn", 800);
      await focusBox(null);
      const elapsed = (Date.now() - tStart) / 1000;
      const remain = Math.max(0.5, maxChDurs[2] - elapsed);
      await sleep(remain * 1000);
      const raw = await rec.stop();
      chFrames.push(raw);
      clickRelSec.push([c1]);
    }
  } finally {
    await stealth.close();
  }

  // Extract step screenshots & poster directly from the recorded screencast frames!
  console.log(`[build-micro-guide] 4. Encoding @2x WebP screenshots and poster from real screencast frames...`);
  const pickFrame = (framesObj, ratio = 0.5) => {
    const arr = framesObj.frames || [];
    if (!arr.length) throw new Error("No frames in chapter");
    const idx = Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * ratio)));
    return arr[idx].file;
  };
  const stepFrameFiles = [
    pickFrame(chFrames[0], 0.45), // Menu open with Settings highlighted
    pickFrame(chFrames[1], 0.30), // Settings modal with Account tab highlighted
    pickFrame(chFrames[2], 0.35), // Account pane with Organization ID in red box
  ];
  for (let i = 0; i < spec.steps.length; i++) {
    const step = spec.steps[i];
    const webpPath = path.join(outAssetsDir, step.shotFile);
    ffmpeg(["-i", stepFrameFiles[i], "-c:v", "libwebp", "-quality", "88", webpPath], `webp-${step.id}`);
  }
  makeShotVariants(outAssetsDir);
  ffmpeg(
    [
      "-i",
      stepFrameFiles[2],
      "-vf",
      "scale=1920:1080:flags=lanczos",
      "-q:v",
      "3",
      path.join(outAssetsDir, "tutorial-poster.jpg"),
    ],
    "poster-jpg",
  );

  // Convert raw chapter frames to base silent MP4s
  const baseSilentChapters = chFrames.map((raw, idx) => {
    const silentMp4 = path.join(workDir, `base-ch${idx + 1}-silent.mp4`);
    framesToVideo(raw, silentMp4, { fps: 30, ...spec.viewport });
    return silentMp4;
  });

  // Now mux each of the 5 ElevenLabs variants into its own MP4 + VTT tracks!
  console.log(`[build-micro-guide] 6. Muxing 5 ElevenLabs video variants with P0001 BGM & Click SFX...`);
  const manifestVariants = [];

  for (const v of spec.variants) {
    const clips = variantVoMap.get(v.id);
    const chMp4s = [];
    const viCues = [];
    const enCues = [];
    const chapterCues = [];
    const clickOffsetsSec = [];
    let cursorSec = 0;

    for (let i = 0; i < 3; i++) {
      const vo = clips[i];
      const chDur = Math.max(vo.duration + 0.35, 3.2);
      const chOut = path.join(workDir, `${v.id}-ch${i + 1}.mp4`);
      ffmpeg(
        [
          "-i",
          baseSilentChapters[i],
          "-i",
          vo.mp3,
          "-filter_complex",
          `[0:v]tpad=stop_mode=clone:stop_duration=10,trim=duration=${chDur.toFixed(3)},setpts=PTS-STARTPTS[v];` +
            `[1:a]apad=whole_dur=${chDur.toFixed(3)}[a]`,
          "-map",
          "[v]",
          "-map",
          "[a]",
          "-c:v",
          "libx264",
          "-preset",
          "fast",
          "-crf",
          "17",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-ar",
          "48000",
          "-ac",
          "2",
          chOut,
        ],
        `mux-${v.id}-ch${i + 1}`,
      );
      const realDur = probeDuration(chOut);
      chMp4s.push(chOut);

      for (const relClick of clickRelSec[i]) {
        if (relClick < realDur) {
          clickOffsetsSec.push(Number((cursorSec + relClick).toFixed(3)));
        }
      }

      viCues.push({ start: cursorSec + 0.08, end: cursorSec + realDur - 0.08, text: v.lines[i] });
      enCues.push({ start: cursorSec + 0.08, end: cursorSec + realDur - 0.08, text: spec.steps[i].enSub });
      chapterCues.push({
        start: cursorSec,
        end: cursorSec + realDur,
        text: `${spec.steps[i].badge} · ${spec.steps[i].label}`,
      });
      cursorSec += realDur;
    }

    const concatTxt = path.join(workDir, `${v.id}-concat.txt`);
    fs.writeFileSync(concatTxt, chMp4s.map((f) => `file '${path.basename(f)}'`).join("\n"));
    const voiceOnlyMp4 = path.join(workDir, `${v.id}-voice.mp4`);
    ffmpeg(
      ["-f", "concat", "-safe", "0", "-i", concatTxt, "-c", "copy", "-movflags", "+faststart", voiceOnlyMp4],
      `concat-${v.id}`,
    );

    const finalVariantMp4 = path.join(outAssetsDir, `tutorial-${v.id}.mp4`);
    mixVideoWithBgmAndClicks({
      videoWithVoicePath: voiceOnlyMp4,
      outMp4Path: finalVariantMp4,
      bgmAudioPath: DEFAULT_BGM_P0001,
      clickOffsetsSec,
      totalDurationSec: cursorSec,
      bgmVolume: v.bgmVolume ?? spec.bgmVolume ?? 0.25,
      workDir,
    });

    const viVttPath = path.join(outAssetsDir, `tutorial-${v.id}.vi.vtt`);
    writeVtt(viVttPath, viCues);

    if (v.id === "v1") {
      fs.copyFileSync(finalVariantMp4, path.join(outAssetsDir, "tutorial.mp4"));
      writeVtt(path.join(outAssetsDir, "tutorial.vi.vtt"), viCues);
      writeVtt(path.join(outAssetsDir, "tutorial.en.vtt"), enCues);
      writeVtt(path.join(outAssetsDir, "tutorial.chapters.vtt"), chapterCues);
      writeSrt(path.join(outAssetsDir, "tutorial.vi.srt"), viCues);
    }

    manifestVariants.push({
      id: v.id,
      name: v.name,
      voiceId: v.voiceId,
      voiceLabel: v.voiceLabel,
      layoutMode: v.layoutMode,
      videoUrl: `/guides/claude-org-id/tutorial-${v.id}.mp4`,
      viVttUrl: `/guides/claude-org-id/tutorial-${v.id}.vi.vtt`,
      durationSec: Number(cursorSec.toFixed(2)),
      chapterStartSec: chapterCues.map((c) => Number(c.start.toFixed(2))),
    });
    console.log(`  ✓ Built ${finalVariantMp4} (${cursorSec.toFixed(2)}s)`);
  }

  fs.writeFileSync(
    path.join(outAssetsDir, "variants-manifest.json"),
    JSON.stringify({ updatedAt: new Date().toISOString(), variants: manifestVariants }, null, 2),
  );
  console.log(`[build-micro-guide] DONE! Built ${manifestVariants.length} real claude.ai + ElevenLabs variants.`);
}

main().catch((err) => {
  console.error("[build-micro-guide] FAILED:", err);
  process.exit(1);
});
