// Capture real 2x (3840x2160) WebP screenshots of P0003 Stealth Browser Console (:5175)
// via P0003 Stealth Agent Pool (headless, never steals window focus).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openStealthPlaywrightPage } from "../../../../scripts/lib/stealth-playwright-page.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(__dirname, "..");
const SHOTS = path.join(SITE, "public", "shots");
const RAW = path.join(__dirname, "raw");
const FFMPEG_CANDIDATES = [
  "E:/Dev/Tool/P0006-Video-Lab/worker/bin/ffmpeg.exe",
  "E:/Dev/Tool/P0009-Auto-Livestream/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe",
  "ffmpeg",
];
const FFMPEG = FFMPEG_CANDIDATES.find((p) => p === "ffmpeg" || fs.existsSync(p)) || "ffmpeg";
const BASE_URL = process.env.STEALTH_UI_URL || "http://127.0.0.1:5175";
const VIEWPORT = { width: 1920, height: 1080 };

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(RAW, { recursive: true });

function toWebp(png, webp) {
  const r = spawnSync(
    FFMPEG,
    ["-y", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-lossless", "0", "-q:v", "88", "-compression_level", "6", webp],
    { encoding: "utf8" },
  );
  if (r.status !== 0) throw new Error(`ffmpeg webp failed for ${png}: ${r.stderr}`);
}

const highlights = {};

async function main() {
  const session = await openStealthPlaywrightPage({ profileCode: "9997" });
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

  const waitReady = async (ms = 800) => {
    await page.waitForTimeout(ms);
    await page
      .evaluate(() => {
        const loader = document.getElementById("hub-boot-loader");
        if (loader) loader.style.display = "none";
      })
      .catch(() => {});
  };

  const snap = async (id, highlightSel) => {
    await lockViewport();
    await waitReady(500);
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
    // Seed dark theme and open Profiles with rich mock rows
    await page.goto(`${BASE_URL}/profiles?stealthSmokePager=1`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.evaluate(() => {
      localStorage.setItem("stealth-console-theme", "dark");
    });
    await page.goto(`${BASE_URL}/profiles?stealthSmokePager=1`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await waitReady(1500);

    // 1. profiles-overview
    await snap("profiles-overview", "main");
    fs.copyFileSync(path.join(SHOTS, "profiles-overview.webp"), path.join(SHOTS, "install.webp"));

    // 2. profile-modal (click first profile row cell to open 3-column ProfileDetailModal)
    const rowCell = page.locator("tbody tr td").nth(1);
    if ((await rowCell.count()) > 0) {
      await rowCell.click({ timeout: 3000 }).catch(() => {});
      await waitReady(900);
    }
    await snap("profile-modal", '[role="dialog"], main');
    await page.keyboard.press("Escape").catch(() => {});
    await waitReady(400);

    // 3. workflow-editor
    await page.goto(`${BASE_URL}/workflow`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await waitReady(1200);
    await snap("workflow-editor", "main");

    // 4. workflow-store
    await page.goto(`${BASE_URL}/workflow?wtab=store`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await waitReady(1200);
    await snap("workflow-store", "main");

    // 5. system-extensions
    await page.goto(`${BASE_URL}/system?stab=extensions`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await waitReady(1200);
    await snap("system-extensions", "main");

    // 6. system-backup
    await page.goto(`${BASE_URL}/system?stab=backup`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    await waitReady(1200);
    await snap("system-backup", "main");

    // Generate 1200x630 OG image from profiles-overview.png
    const ogPng = path.join(SITE, "public", "og.png");
    spawnSync(
      FFMPEG,
      [
        "-y",
        "-loglevel",
        "error",
        "-i",
        path.join(RAW, "profiles-overview.png"),
        "-vf",
        "scale=1200:675,crop=1200:630:0:0",
        ogPng,
      ],
      { encoding: "utf8" },
    );

    fs.writeFileSync(path.join(__dirname, "highlights.json"), JSON.stringify(highlights, null, 2));
    console.log("Captured all P0003 Stealth Browser Console screenshots.");
  } finally {
    await session.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
