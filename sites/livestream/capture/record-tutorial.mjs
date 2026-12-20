#!/usr/bin/env node
/**
 * Record the Auto Livestream 24/7 (P0009) bilingual narrated walkthrough in a headless P0003
 * agent-pool profile (1920x1080 @ 30fps), narrated by edge-tts (vi-VN-HoaiMyNeural),
 * with burned-in VI/EN glass subtitles, tactile UI click SFX, and sidechain-ducked P0001 BGM.
 *
 *   node Tool/P0008-Landing-Platform/sites/livestream/capture/record-tutorial.mjs [--keep]
 *
 * Outputs (sites/livestream/public/video/):
 *   tutorial.mp4 + tutorial.vi.vtt + tutorial.en.vtt + tutorial.chapters.vtt + tutorial-poster.jpg
 *   <chapter>.mp4 + <chapter>.vi.vtt + <chapter>.en.vtt  (install, library, system)
 */
import fs from "node:fs";
import http from "node:http";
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
const guard = acquireWorkerSingletonGuard("p0009-record-tutorial", { maxRuntimeMs: 10 * 60_000 });
process.on("exit", () => guard?.release?.());

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(__dirname, "..");
const TMP = path.join(SITE, ".record-tmp");
const OUT = path.join(SITE, "public", "video");
const P0009_DIST = path.resolve(__dirname, "../../../../P0009-Auto-Livestream/dist");
const args = process.argv.slice(2);
const W = 1920;
const H = 1080;
const FPS = 30;
const AUDIO_LEAD = 0.22;

const t0 = Date.now();
const log = (...m) => console.log(`[p0009-record +${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const d of [TMP, OUT]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function startDistServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let filePath = path.join(rootDir, urlPath === "/" ? "index.html" : urlPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(rootDir, "index.html");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

const SEED_JOBS = [
  {
    id: "job-lofi-01",
    code: "CH0001",
    channelName: "Lofi Chill Study Beats 24/7",
    sourceType: "drive",
    localPath: "",
    localPaths: [],
    driveUrl: "https://drive.google.com/file/d/19rBPbzba2CMVrr55vfgecI7OEb4v7GF_/view?usp=drive_link",
    driveUrls: [
      "https://drive.google.com/file/d/19rBPbzba2CMVrr55vfgecI7OEb4v7GF_/view?usp=drive_link",
      "https://drive.google.com/file/d/1ei4fSYgL0x-Z_PZ6DwDbnMwIOoaRlHDH/view?usp=drive_link",
    ],
    drivePlayMode: "sequential",
    driveLastIndex: 0,
    rtmpBase: "rtmp://a.rtmp.youtube.com/live2",
    primaryRtmpUrl: "rtmp://a.rtmp.youtube.com/live2",
    backupRtmpUrl: "rtmp://b.rtmp.youtube.com/live2?backup=1",
    streamKey: "4x9k-m28v-p93q-77wz-cf01",
    status: "running",
    publishMode: "immediate",
    scheduledAt: "",
    liveStartedAt: Date.now() - 14250000,
    liveElapsedMs: 14250000,
    lastMessage: "Streaming 1080p60 · 6,500 kbps · 0 dropped frames",
    updatedAt: "00:25:10",
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    note: "24/7 main channel — sequential loop from Google Drive playlist",
    activityLog: [
      { at: new Date(Date.now() - 600000).toISOString(), message: "FFmpeg CBR 6500k · 60.0 fps · speed=1.00x" },
      { at: new Date(Date.now() - 3600000).toISOString(), message: "Seamless playlist loop: track #2 started" },
      { at: new Date(Date.now() - 14250000).toISOString(), message: "Connected to rtmp://a.rtmp.youtube.com/live2" },
    ],
  },
  {
    id: "job-rain-02",
    code: "CH0002",
    channelName: "Cozy Rain & Thunder Ambience",
    sourceType: "local",
    localPath: "D:\\Media\\Livestream\\rain-4k-master-loop.mp4",
    localPaths: [
      "D:\\Media\\Livestream\\rain-4k-master-loop.mp4",
      "D:\\Media\\Livestream\\fireplace-night-loop.mp4",
    ],
    driveUrl: "",
    driveUrls: [],
    drivePlayMode: "sequential",
    driveLastIndex: 0,
    rtmpBase: "rtmp://a.rtmp.youtube.com/live2",
    primaryRtmpUrl: "rtmp://a.rtmp.youtube.com/live2",
    backupRtmpUrl: "rtmp://b.rtmp.youtube.com/live2?backup=1",
    streamKey: "9b2t-v41n-k80r-31xm-dp02",
    status: "running",
    publishMode: "immediate",
    scheduledAt: "",
    liveStartedAt: Date.now() - 48600000,
    liveElapsedMs: 48600000,
    lastMessage: "Streaming 1080p30 · NVENC H.264 · Loop #14",
    updatedAt: "00:25:08",
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    note: "Local SSD continuous stream with automatic backup RTMP failover",
    activityLog: [
      { at: new Date(Date.now() - 900000).toISOString(), message: "Local loop #14 active · bitrate=4500kbits/s" },
      { at: new Date(Date.now() - 48600000).toISOString(), message: "Started local stream job CH0002" },
    ],
  },
  {
    id: "job-space-03",
    code: "CH0003",
    channelName: "Deep Space Documentary Live",
    sourceType: "drive",
    localPath: "",
    localPaths: [],
    driveUrl: "https://drive.google.com/file/d/1ei4fSYgL0x-Z_PZ6DwDbnMwIOoaRlHDH/view?usp=drive_link",
    driveUrls: ["https://drive.google.com/file/d/1ei4fSYgL0x-Z_PZ6DwDbnMwIOoaRlHDH/view?usp=drive_link"],
    drivePlayMode: "random",
    driveLastIndex: 0,
    rtmpBase: "rtmp://a.rtmp.youtube.com/live2",
    primaryRtmpUrl: "rtmp://a.rtmp.youtube.com/live2",
    backupRtmpUrl: "rtmp://b.rtmp.youtube.com/live2?backup=1",
    streamKey: "7h5p-q19d-w62c-84jr-st03",
    status: "scheduled",
    publishMode: "scheduled",
    scheduledAt: new Date(Date.now() + 3600000 * 2).toISOString().slice(0, 16),
    liveStartedAt: 0,
    liveElapsedMs: 0,
    lastMessage: "Scheduled auto-start in 2h 00m",
    updatedAt: "00:20:00",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    note: "Prime-time premiere stream",
    activityLog: [{ at: new Date(Date.now() - 1800000).toISOString(), message: "Armed timer for scheduled broadcast" }],
  },
];

const SEED_DRIVE_LIBRARY = [
  {
    id: "drive-01",
    code: "DV0001",
    url: "https://drive.google.com/file/d/19rBPbzba2CMVrr55vfgecI7OEb4v7GF_/view?usp=drive_link",
    name: "Lofi-Study-Session-Vol1-1080p60.mp4",
    group: "Lofi 24/7",
    duration: "03:45:20",
    resolution: "1920x1080",
    size: "4.82 GB",
    addedAt: "28/10/2026",
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date().toISOString(),
    note: "Master 60fps loop with normalized -14 LUFS audio",
    metadataStatus: "ready",
    metadataMessage: "H.264 High · 1920x1080 · 60fps · AAC 320kbps",
    metadataChecked: true,
    metadataProbeMode: "deep",
  },
  {
    id: "drive-02",
    code: "DV0002",
    url: "https://drive.google.com/file/d/1ei4fSYgL0x-Z_PZ6DwDbnMwIOoaRlHDH/view?usp=drive_link",
    name: "Lofi-Midnight-Coding-Mix-Vol2.mp4",
    group: "Lofi 24/7",
    duration: "04:12:15",
    resolution: "1920x1080",
    size: "5.40 GB",
    addedAt: "28/10/2026",
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    updatedAt: new Date().toISOString(),
    note: "Seamless loop part 2",
    metadataStatus: "ready",
    metadataMessage: "H.264 High · 1920x1080 · 60fps · AAC 320kbps",
    metadataChecked: true,
    metadataProbeMode: "deep",
  },
  {
    id: "drive-03",
    code: "DV0003",
    url: "https://drive.google.com/file/d/1A8kLp90xZyW21mQvB77cR44tN10sF88_/view?usp=drive_link",
    name: "Deep-Space-Odyssey-4K-Remaster.mp4",
    group: "Documentary",
    duration: "02:30:00",
    resolution: "3840x2160",
    size: "8.15 GB",
    addedAt: "28/10/2026",
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date().toISOString(),
    note: "UHD documentary source for CH0003",
    metadataStatus: "ready",
    metadataMessage: "HEVC · 3840x2160 · 30fps · AAC 256kbps",
    metadataChecked: true,
    metadataProbeMode: "quick",
  },
];

const SEED_RUN_HISTORY = [
  {
    id: "run-01",
    jobId: "job-lofi-01",
    channelCode: "CH0001",
    channelName: "Lofi Chill Study Beats 24/7",
    sourceType: "drive",
    sourceSummary: "Drive (2 videos · Sequential)",
    status: "running",
    startedAt: new Date(Date.now() - 14250000).toISOString(),
    durationMs: 14250000,
    usingBackupRtmp: false,
    message: "Streaming 1080p60 · 6,500 kbps · 0 dropped frames",
  },
  {
    id: "run-02",
    jobId: "job-rain-02",
    channelCode: "CH0002",
    channelName: "Cozy Rain & Thunder Ambience",
    sourceType: "local",
    sourceSummary: "Local (2 files · Loop)",
    status: "running",
    startedAt: new Date(Date.now() - 48600000).toISOString(),
    durationMs: 48600000,
    usingBackupRtmp: false,
    message: "Streaming 1080p30 · NVENC H.264 · Loop #14",
  },
];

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

/* ------------------------------------------------------------ 2. Start local dist server & Stealth page */
const { server, baseUrl: BASE } = await startDistServer(P0009_DIST);

const scenes = [
  {
    id: "streams-overview",
    chapter: "install",
    async run(ctx) {
      const firstRow = ctx.page.locator("tbody tr").first();
      if (await firstRow.count()) {
        await ctx.moveTo(firstRow);
        await sleep(500);
      }
      await ctx.focus("main", "#a78bfa");
      await sleep(1000);
      await ctx.focus(null);
    },
  },
  {
    id: "stream-detail",
    chapter: "install",
    async run(ctx) {
      const rowCell = ctx.page.locator("tbody tr td").nth(2);
      if (await rowCell.count()) {
        await ctx.click(rowCell, { after: 750 });
      }
      const dlg = ctx.page.locator('[role="dialog"]').first();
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
    id: "library-overview",
    chapter: "library",
    async run(ctx) {
      await ctx.navigate(`${BASE}/?screen=library`);
      const firstRow = ctx.page.locator("tbody tr").first();
      if (await firstRow.count()) {
        await ctx.moveTo(firstRow);
        await sleep(450);
      }
      await ctx.focus("main", "#34d399");
      await sleep(1000);
      await ctx.focus(null);
    },
  },
  {
    id: "system-overview",
    chapter: "system",
    async run(ctx) {
      await ctx.navigate(`${BASE}/?screen=system`);
      const verChip = ctx.page.locator("header button").first();
      if (await verChip.count()) {
        await ctx.moveTo(verChip);
        await sleep(450);
      }
      await ctx.focus("main", "#38bdf8");
      await sleep(1000);
      await ctx.focus(null);
    },
  },
];

process.env.STEALTH_AGENT_KEY ||= "p0009-guide-record";
const { page, close, profile, browser } = await openStealthPlaywrightPage({
  profileCode: "9996",
  viewport: { width: W, height: H },
});
log(`stealth profile ${profile}`);

const marks = [];
let rec;
try {
  await page.addInitScript(() => {
    const CSS = `
      *, *::before, *::after { caret-color: transparent !important; }
      vite-error-overlay, #hub-boot-loader { display: none !important; }
      .hub-toast-viewport, [data-sonner-toaster] { display: none !important; }
    `;
    const install = () => {
      if (!document.getElementById("__cap_css") && document.head) {
        const st = document.createElement("style");
        st.id = "__cap_css";
        st.textContent = CSS;
        document.head.appendChild(st);
      }
    };
    window.__sweepPrivacy = install;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", install, { once: true });
    } else {
      install();
    }
    window.streaming = {
      checkFfmpeg: async () => ({
        ok: true,
        message: "Ready · FFmpeg 7.1 bundled (libx264 / NVENC / AAC)",
      }),
      readReleaseLog: async () => ({
        ok: true,
        entries: [
          {
            version: "0.1.77",
            timestamp: "2026-11-12 16:00",
            title: "1-Click Header Auto-Update & Google Drive Deep Probe",
            items: [
              "Added 1-Click Header Auto-Update directly from GitHub Releases with SHA-256 verification.",
              "Bundled FFmpeg 7.1 runtime with automatic Backup RTMP failover watchdog.",
              "Added Quick and Deep FFmpeg metadata probing for Google Drive video playlists.",
            ],
          },
        ],
      }),
      startJob: async () => ({ ok: true }),
      stopJob: async () => ({ ok: true, stopped: true }),
      probeDriveLink: async () => ({
        ok: true,
        duration: "03:45:20",
        resolution: "1920x1080",
        size: "4.82 GB",
        message: "H.264 High · 1920x1080 · 60fps · AAC 320kbps",
      }),
    };
  });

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
    async navigate(url) {
      if (rec && activeSeg) activeSeg.clicks.push(Math.max(0.02, rec.now() - activeSeg.start));
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15_000 }).catch(() => {});
      await sleep(650);
      await page.evaluate(() => window.__sweepPrivacy?.()).catch(() => {});
      await ensureOverlay(page).catch(() => {});
      lastAct = rec?.now() ?? 0;
    },
  };

  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 15_000 });
  await page.evaluate(
    ({ jobs, library, history }) => {
      localStorage.setItem("yt-multistream-theme", "dark");
      localStorage.setItem("yt-multistream-jobs", JSON.stringify(jobs));
      localStorage.setItem("yt-multistream-drive-library", JSON.stringify(library));
      localStorage.setItem("yt-multistream-run-history", JSON.stringify(history));
    },
    { jobs: SEED_JOBS, library: SEED_DRIVE_LIBRARY, history: SEED_RUN_HISTORY },
  );
  await page.reload({ waitUntil: "networkidle", timeout: 15_000 }).catch(() => {});
  await sleep(800);
  await page.evaluate(() => window.__sweepPrivacy?.());
  await ensureOverlay(page);
  await cursor.card(true, narration.intro);
  await sleep(800);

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
        await sleep(300);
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
  server.close();
}

/* ------------------------------------------------------------ 3. Post-process: raw -> synced clips -> BGM + Click SFX */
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

const posterClip = clips.find((c) => c.id === "streams-overview") ?? clips[1] ?? clips[0];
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
