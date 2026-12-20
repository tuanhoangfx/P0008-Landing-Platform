// Capture real 2x (3840x2160) WebP screenshots of P0009 Auto Livestream 24/7
// via P0003 Stealth Agent Pool (headless, never steals window focus).
// Serves built P0009/dist over a temporary local HTTP server for instant (<100ms) rendering.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openStealthPlaywrightPage } from "../../../../scripts/lib/stealth-playwright-page.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(__dirname, "..");
const SHOTS = path.join(SITE, "public", "shots");
const RAW = path.join(__dirname, "raw");
const P0009_DIST = path.resolve(__dirname, "../../../../P0009-Auto-Livestream/dist");
const FFMPEG_CANDIDATES = [
  "E:/Dev/Tool/P0006-Video-Lab/worker/bin/ffmpeg.exe",
  "E:/Dev/Tool/P0009-Auto-Livestream/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe",
  "ffmpeg",
];
const FFMPEG = FFMPEG_CANDIDATES.find((p) => p === "ffmpeg" || fs.existsSync(p)) || "ffmpeg";
const VIEWPORT = { width: 1920, height: 1080 };

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(RAW, { recursive: true });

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

function toWebp(png, webp) {
  const r = spawnSync(
    FFMPEG,
    ["-y", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-lossless", "0", "-q:v", "88", "-compression_level", "6", webp],
    { encoding: "utf8" },
  );
  if (r.status !== 0) throw new Error(`ffmpeg webp failed for ${png}: ${r.stderr}`);
}

const highlights = {};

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
  {
    id: "job-jazz-04",
    code: "CH0004",
    channelName: "Tokyo Night Jazz Cafe Radio",
    sourceType: "local",
    localPath: "D:\\Media\\Livestream\\tokyo-jazz-mix-01.mp4",
    localPaths: ["D:\\Media\\Livestream\\tokyo-jazz-mix-01.mp4"],
    driveUrl: "",
    driveUrls: [],
    drivePlayMode: "sequential",
    driveLastIndex: 0,
    rtmpBase: "rtmp://a.rtmp.youtube.com/live2",
    primaryRtmpUrl: "rtmp://a.rtmp.youtube.com/live2",
    backupRtmpUrl: "rtmp://b.rtmp.youtube.com/live2?backup=1",
    streamKey: "3c8m-z54k-n12b-90vy-jz04",
    status: "idle",
    publishMode: "immediate",
    scheduledAt: "",
    liveStartedAt: 0,
    liveElapsedMs: 28800000,
    lastMessage: "Ready · Last session 8h 00m completed cleanly",
    updatedAt: "23:50:12",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    note: "Weekend jazz stream preset",
    activityLog: [{ at: new Date(Date.now() - 3600000).toISOString(), message: "Stream stopped cleanly after 8h session" }],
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
  {
    id: "run-03",
    jobId: "job-jazz-04",
    channelCode: "CH0004",
    channelName: "Tokyo Night Jazz Cafe Radio",
    sourceType: "local",
    sourceSummary: "Local (tokyo-jazz-mix-01.mp4)",
    status: "completed",
    startedAt: new Date(Date.now() - 43200000).toISOString(),
    endedAt: new Date(Date.now() - 14400000).toISOString(),
    durationMs: 28800000,
    usingBackupRtmp: false,
    message: "Completed 8h 00m broadcast cleanly",
  },
];

async function main() {
  const { server, baseUrl: BASE_URL } = await startDistServer(P0009_DIST);
  const session = await openStealthPlaywrightPage({ profileCode: "9996" });
  const { page } = session;
  const cdp = await page.context().newCDPSession(page);

  const lockViewport = async () => {
    await page.setViewportSize(VIEWPORT);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: VIEWPORT.width,
      height: VIEWPORT.height,
      deviceScaleFactor: 2,
      mobile: false,
    });
  };
  await lockViewport();

  const waitReady = async (ms = 600) => {
    await page.waitForSelector("main", { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(ms);
    await page
      .evaluate(() => {
        const loader = document.getElementById("hub-boot-loader");
        if (loader) loader.remove();
      })
      .catch(() => {});
  };

  const snap = async (id, highlightSel) => {
    await lockViewport();
    await waitReady(400);
    if (highlightSel) {
      const box = await page.evaluate((sel) => {
        const candidates = String(sel).split(",").map((s) => s.trim()).filter(Boolean);
        let el = null;
        for (const c of candidates) {
          el = document.querySelector(c);
          if (el) break;
        }
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return null;
        return {
          x: +((r.left / window.innerWidth) * 100).toFixed(1),
          y: +((r.top / window.innerHeight) * 100).toFixed(1),
          w: +((r.width / window.innerWidth) * 100).toFixed(1),
          h: +((r.height / window.innerHeight) * 100).toFixed(1),
        };
      }, highlightSel);
      if (box) highlights[id] = box;
    }
    const png = path.join(RAW, `${id}.png`);
    const webp = path.join(SHOTS, `${id}.webp`);
    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
    });
    fs.writeFileSync(png, Buffer.from(data, "base64"));
    toWebp(png, webp);
    const kb = Math.round(fs.statSync(webp).size / 1024);
    console.log(`  shot ${id.padEnd(24)} ${kb} KB`, highlights[id] || "");
  };

  try {
    await page.addInitScript(() => {
      window.streaming = {
        checkFfmpeg: async () => ({
          ok: true,
          message: "Ready · FFmpeg 7.1 bundled (libx264 / NVENC / AAC)",
        }),
        readReleaseLog: async () => ({
          ok: true,
          entries: [
            {
              version: "0.1.54",
              timestamp: "2026-10-28 23:45",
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
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 15000 });
    await page.evaluate(
      ({ jobs, library, history }) => {
        localStorage.setItem("yt-multistream-theme", "dark");
        localStorage.setItem("yt-multistream-jobs", JSON.stringify(jobs));
        localStorage.setItem("yt-multistream-drive-library", JSON.stringify(library));
        localStorage.setItem("yt-multistream-run-history", JSON.stringify(history));
      },
      { jobs: SEED_JOBS, library: SEED_DRIVE_LIBRARY, history: SEED_RUN_HISTORY },
    );
    await page.reload({ waitUntil: "networkidle", timeout: 15000 }).catch(() => {});
    await waitReady(900);

    // 1. streams-overview
    await snap("streams-overview", "main");
    fs.copyFileSync(path.join(SHOTS, "streams-overview.webp"), path.join(SHOTS, "install.webp"));

    // 2. stream-detail (click channel name cell td[2] to open StreamDetailModal)
    const rowCell = page.locator("tbody tr td").nth(2);
    if ((await rowCell.count()) > 0) {
      await rowCell.click({ timeout: 2000 }).catch(() => {});
      await waitReady(700);
    }
    await snap("stream-detail", '[role="dialog"], main');
    await page.keyboard.press("Escape").catch(() => {});
    await waitReady(300);

    // 3. library-overview
    await page.goto(`${BASE_URL}/?screen=library`, { waitUntil: "networkidle", timeout: 15000 }).catch(() => {});
    await waitReady(900);
    await snap("library-overview", "main");

    // 4. system-overview
    await page.goto(`${BASE_URL}/?screen=system`, { waitUntil: "networkidle", timeout: 15000 }).catch(() => {});
    await waitReady(900);
    await snap("system-overview", "main");

    // Generate 1200x630 OG image from streams-overview.png
    const ogPng = path.join(SITE, "public", "og.png");
    spawnSync(
      FFMPEG,
      [
        "-y",
        "-loglevel",
        "error",
        "-i",
        path.join(RAW, "streams-overview.png"),
        "-vf",
        "scale=1200:675,crop=1200:630:0:0",
        ogPng,
      ],
      { encoding: "utf8" },
    );

    fs.writeFileSync(path.join(__dirname, "highlights.json"), JSON.stringify(highlights, null, 2));
    console.log("Captured all P0009 Auto Livestream 24/7 screenshots.");
  } finally {
    await session.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
