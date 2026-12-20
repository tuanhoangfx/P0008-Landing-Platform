#!/usr/bin/env node
/**
 * Capture the 6 real IDE Console (P0010) screenshots + og.png in a headless P0003 Stealth
 * agent-pool profile (1920x1080 @2x DPR -> 3840x2160 WebP q88).
 * Read-only: opens modals/dialogs and closes via Escape/Cancel, masking real e-mails before capture.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openStealthPlaywrightPage } from "../../../../scripts/lib/stealth-playwright-page.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(__dirname, "..");
const TMP = path.join(SITE, ".capture-tmp");
const PNG_DIR = path.join(TMP, "png");
const SHOTS = path.join(SITE, "public", "shots");
const HIGHLIGHTS = path.join(__dirname, "highlights.json");
const FFMPEG = process.env.VIDEO_LAB_FFMPEG || "E:/Dev/Tool/P0006-Video-Lab/worker/bin/ffmpeg.exe";

const BASE = "http://127.0.0.1:3010";
const WIDTH = 1920;
const HEIGHT = 1080;
const DPR = 2;

process.env.STEALTH_AGENT_KEY = "p0010-guide-capture";

for (const d of [TMP, PNG_DIR, SHOTS]) fs.mkdirSync(d, { recursive: true });

function ff(args) {
  const r = spawnSync(FFMPEG, ["-y", "-loglevel", "error", ...args], { encoding: "utf8", windowsHide: true });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr || r.stdout}`);
}

const healthRes = await fetch("http://127.0.0.1:6012/api/health");
if (!healthRes.ok) throw new Error("P0010 Host :6012 not reachable — run ensure-dev-product.cjs P0010");

const { page, close, profile } = await openStealthPlaywrightPage({ viewport: { width: WIDTH, height: HEIGHT } });
console.log(`[p0010-capture] stealth profile ${profile}`);

const highlights = {};
const pct = (v, total) => Math.round((v / total) * 1000) / 10;

const CAPTURE_CSS = `
  *, *::before, *::after { caret-color: transparent !important; }
  vite-error-overlay { display: none !important; }
  .hub-toast-viewport, [data-sonner-toaster] { display: none !important; }
`;

async function applyPrivacyMask() {
  await page.evaluate((css) => {
    if (!document.getElementById("__cap_css")) {
      const s = document.createElement("style");
      s.id = "__cap_css";
      s.textContent = css;
      document.head.appendChild(s);
    }
    if (!window.__emailMap) window.__emailMap = new Map();
    const map = window.__emailMap;
    const emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
    const sanitizeEmail = (m) => {
      if (/^dev\d+@workspace\.dev$/i.test(m) || m.endsWith("@codex.local")) return m;
      const k = m.toLowerCase();
      if (!map.has(k)) {
        const idx = String(map.size + 1).padStart(2, "0");
        map.set(k, `dev${idx}@workspace.dev`);
      }
      return map.get(k);
    };
    const fixText = (str) => {
      if (!str) return str;
      return str.replace(emailRe, sanitizeEmail);
    };
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const next = fixText(n.nodeValue);
      if (next !== n.nodeValue) n.nodeValue = next;
    }
    for (const el of document.querySelectorAll("[title],[aria-label],input,textarea")) {
      for (const attr of ["title", "aria-label"]) {
        const v = el.getAttribute(attr);
        if (v) {
          const nv = fixText(v);
          if (nv !== v) el.setAttribute(attr, nv);
        }
      }
    }
  }, CAPTURE_CSS);
}

const cdp = await page.context().newCDPSession(page);
await cdp.send("Emulation.setDeviceMetricsOverride", {
  width: WIDTH,
  height: HEIGHT,
  deviceScaleFactor: DPR,
  mobile: false,
});

async function shoot(id, selector = "main") {
  await applyPrivacyMask();
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.mouse.move(WIDTH - 4, HEIGHT - 4);
  await page.waitForTimeout(450);

  const rect = await page.evaluate((sel) => {
    const el = document.querySelector(sel) || document.querySelector("table") || document.body;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  }, selector);

  const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const png = path.join(PNG_DIR, `${id}.png`);
  fs.writeFileSync(png, Buffer.from(shot.data, "base64"));
  ff([
    "-i",
    png,
    "-c:v",
    "libwebp",
    "-quality",
    "88",
    "-compression_level",
    "6",
    "-preset",
    "text",
    "-frames:v",
    "1",
    "-update",
    "1",
    path.join(SHOTS, `${id}.webp`),
  ]);
  if (id === "accounts-overview") {
    ff([
      "-i",
      png,
      "-vf",
      "scale=1200:675:flags=lanczos,crop=1200:630:0:0",
      "-frames:v",
      "1",
      "-update",
      "1",
      path.join(SITE, "public", "og.png"),
    ]);
  }
  if (rect && rect.width > 10 && rect.height > 10) {
    highlights[id] = {
      x: pct(Math.max(0, rect.x), WIDTH),
      y: pct(Math.max(0, rect.y), HEIGHT),
      w: pct(Math.min(rect.width, WIDTH - Math.max(0, rect.x)), WIDTH),
      h: pct(Math.min(rect.height, HEIGHT - Math.max(0, rect.y)), HEIGHT),
    };
  }
  fs.writeFileSync(HIGHLIGHTS, `${JSON.stringify(highlights, null, 2)}\n`, "utf8");
  console.log(`[p0010-capture] saved shots/${id}.webp`);
}

async function clickSidebarTab(label) {
  const clicked = await page.evaluate((lbl) => {
    const btns = [...document.querySelectorAll("aside button, aside a, nav button")];
    const hit = btns.find((b) => (b.innerText || b.textContent || "").trim().toLowerCase().includes(lbl.toLowerCase()));
    if (hit) {
      hit.click();
      return true;
    }
    return false;
  }, label);
  if (!clicked) throw new Error(`Sidebar tab not found: ${label}`);
  await page.waitForTimeout(900);
}

try {
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 30_000 });
  await page.waitForFunction(() => document.querySelectorAll("table tbody tr").length > 3, null, { timeout: 20_000 });
  await page.waitForTimeout(800);

  // 1. accounts-overview
  await shoot("accounts-overview", "table");

  // 2. account-detail-modal
  await page.evaluate(() => {
    const firstRow = document.querySelector("table tbody tr");
    if (firstRow) firstRow.click();
  });
  await page.waitForTimeout(700);
  const modalOpen = await page.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
  if (!modalOpen) {
    await page.evaluate(() => {
      const detailBtn = [...document.querySelectorAll("button")].find((b) =>
        /detail/i.test((b.innerText || b.getAttribute("aria-label") || "").trim()),
      );
      detailBtn?.click();
    });
    await page.waitForTimeout(700);
  }
  await shoot("account-detail-modal", '[role="dialog"]');
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // 3. stealth-enroll-dialog
  await page.evaluate(() => {
    const enrollBtn = [...document.querySelectorAll("button")].find((b) =>
      /stealth enroll/i.test((b.innerText || b.getAttribute("title") || "").trim()),
    );
    enrollBtn?.click();
  });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const inp = document.querySelector('[role="dialog"] input');
    if (inp) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      setter?.call(inp, "codex:0028");
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await shoot("stealth-enroll-dialog", '[role="dialog"]');
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // 4. quota-workspace
  await clickSidebarTab("Quota");
  await shoot("quota-workspace", "table");

  // 5. sessions-workspace
  await clickSidebarTab("Sessions");
  await shoot("sessions-workspace", "table");

  // 6. upstream-gate
  await clickSidebarTab("Upstream");
  await shoot("upstream-gate", "table");

  // Merge measured highlights into steps.json
  const stepsPath = path.join(SITE, "content", "steps.json");
  const steps = JSON.parse(fs.readFileSync(stepsPath, "utf8"));
  for (const s of steps) {
    if (highlights[s.id]) s.highlight = highlights[s.id];
  }
  fs.writeFileSync(stepsPath, `${JSON.stringify(steps, null, 2)}\n`, "utf8");
} finally {
  await close().catch(() => {});
  fs.rmSync(TMP, { recursive: true, force: true });
}
