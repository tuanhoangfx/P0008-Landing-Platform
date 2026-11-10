#!/usr/bin/env node
/**
 * Generate the Desk Console (Folder Sync · Clips · Runners · System) tutorial video
 * (`sites/sync/public/video/tutorial.mp4` + `.vi.vtt` + `.en.vtt` + `.chapters.vtt` + `tutorial-poster.jpg`)
 * from the 3840×2160 @2x screenshots in `sites/sync/public/shots/*.webp` and Edge-TTS narration.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ffmpeg, tts, writeVtt } from "../../../engine/recorder/media.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(__dirname, "..");
const SHOTS = path.join(SITE, "public", "shots");
const OUT = path.join(SITE, "public", "video");
const TMP = path.join(SITE, ".capture-tmp", "video");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const CHAPTERS = [
  {
    id: "drives",
    title: "Drives · Kết nối Google Drive",
    cues: [
      {
        shot: "drives-list",
        vi: "Bước 1: Trong menu Drive Sync bên trái, mở Drives và nhấn nút New hoặc Sign in để kết nối tài khoản Google Drive.",
        en: "Step 1: Under Drive Sync in the left sidebar, open Drives and click New or Sign in to connect a Google Drive account.",
      },
      {
        shot: "drive-detail",
        vi: "Sau khi xác nhận trên trình duyệt, Desk Console tự động thống kê dung lượng trống, số lượng tệp và cấu hình Proxy riêng cho từng tài khoản.",
        en: "Once authorized in your browser, Desk Console indexes free storage, file counts, and per-account proxy settings automatically.",
      },
    ],
  },
  {
    id: "jobs",
    title: "Tạo Job đồng bộ",
    cues: [
      {
        shot: "job-new",
        vi: "Bước 2: Chuyển sang màn hình Jobs và nhấn nút New, chọn chế độ đồng bộ hai chiều Two-way cùng thời gian chờ Debounce 20 giây.",
        en: "Step 2: Switch to Jobs and click New, then choose Two-way bisync mode with a 20-second Debounce settle time.",
      },
      {
        shot: "job-folder-pick",
        vi: "Chọn thư mục trên máy tính và thư mục Google Drive ngay trong hộp thoại, kèm bộ lọc tự động bỏ qua tệp rác.",
        en: "Pick your PC folder and Google Drive folder right inside the dialog, complete with pre-filled junk exclude rules.",
      },
    ],
  },
  {
    id: "monitor",
    title: "Theo dõi · History & Console",
    cues: [
      {
        shot: "jobs-kpi-filter",
        vi: "Bước 3: Dùng dải thẻ chỉ số KPI phía trên để lọc nhanh các Job Đã đồng bộ, Đang chạy hoặc Lỗi, và bật tắt theo dõi tự động.",
        en: "Step 3: Use the top KPI strip to filter Synced, Syncing, or Failed jobs, and toggle real-time folder watchers.",
      },
      {
        shot: "jobs-console",
        vi: "Ở cột bên phải, theo dõi lịch sử từng lượt đồng bộ trong History và nhật ký rclone trực tiếp trong Console.",
        en: "On the right rail, inspect every sync pass in History and read live rclone logs inside Console.",
      },
    ],
  },
  {
    id: "detail",
    title: "Đối chiếu cây thư mục",
    cues: [
      {
        shot: "job-detail",
        vi: "Bước 4: Nhấp vào một dòng Job để mở hộp thoại chi tiết, chỉnh sửa cấu hình hoặc xem nhật ký thay đổi.",
        en: "Step 4: Click any job row to open its detail modal, adjust settings, or review the change log.",
      },
      {
        shot: "job-detail-folders",
        vi: "Mục Folders gộp cây thư mục máy tính và Google Drive để đối chiếu từng tệp và xử lý bản xung đột bằng một cú bấm.",
        en: "The Folders tab merges your PC and Drive trees to compare files side by side and resolve conflicts in one click.",
      },
    ],
  },
  {
    id: "clips",
    title: "Clips & Paste Picker (Ctrl+Shift+Q)",
    cues: [
      {
        shot: "clips-overview",
        vi: "Bước 5: Màn hình Clips tự động lưu lịch sử văn bản, liên kết, hình ảnh bạn sao chép và cho phép bấm Ctrl Shift Q để dán nhanh ở mọi ứng dụng.",
        en: "Step 5: The Clips screen captures copied text, links, and images automatically, and lets you press Ctrl+Shift+Q to paste anywhere.",
      },
    ],
  },
  {
    id: "runners",
    title: "Runners & PC Optimizer",
    cues: [
      {
        shot: "runners-overview",
        vi: "Bước 6: Màn hình Runners quản lý các dịch vụ cục bộ kèm nút bật tắt nhanh và bảng log thời gian thực.",
        en: "Step 6: The Runners screen manages local services with one-click start/stop controls and a live console rail.",
      },
      {
        shot: "system-optimizer",
        vi: "Trong System, công cụ PC Optimizer giúp theo dõi tiến trình và bấm Optimize All để giải phóng RAM nền ngay lập tức.",
        en: "Inside System, PC Optimizer monitors processes and reclaims background RAM in one click with Optimize All.",
      },
    ],
  },
  {
    id: "system",
    title: "System · Mạng & an toàn",
    cues: [
      {
        shot: "system-network",
        vi: "Bước 7: Tinh chỉnh giới hạn băng thông, Proxy HTTP hoặc SOCKS5 tự chuyển về kết nối trực tiếp khi mạng gián đoạn.",
        en: "Step 7: Fine-tune bandwidth limits and HTTP or SOCKS5 proxies with automatic Direct failover.",
      },
      {
        shot: "system-safety",
        vi: "Mọi tệp xóa hoặc ghi đè đều được bảo vệ an toàn trong Thùng rác Google Drive và thư mục sao lưu theo mốc giờ.",
        en: "Every deleted or overwritten file stays protected in Google Drive Trash and timestamped local backup folders.",
      },
    ],
  },
];

console.log("[record-tutorial] generating TTS & segments...");
const viCues = [];
const enCues = [];
const chapterCues = [];
const segFiles = [];
let cursor = 0;
let idx = 0;

for (const ch of CHAPTERS) {
  const chStart = cursor;
  for (const c of ch.cues) {
    idx += 1;
    const seg = path.join(TMP, `seg-${String(idx).padStart(2, "0")}.mp4`);
    const shotPath = path.join(SHOTS, `${c.shot}.webp`);
    if (!fs.existsSync(shotPath)) throw new Error(`Missing shot: ${shotPath}`);

    const { mp3, duration: audioDur } = tts(c.vi, TMP, { key: `cue-${String(idx).padStart(2, "0")}` });
    const padBefore = 0.25;
    const padAfter = 0.35;
    const totalDur = Number((padBefore + audioDur + padAfter).toFixed(3));

    viCues.push({ start: cursor + padBefore, end: cursor + padBefore + audioDur, text: c.vi });
    enCues.push({ start: cursor + padBefore, end: cursor + padBefore + audioDur, text: c.en });

    // Render 1920x1080 H.264 + AAC segment from the 3840x2160 WebP shot with padded audio
    ffmpeg([
      "-loop", "1",
      "-t", String(totalDur),
      "-i", shotPath,
      "-i", mp3,
      "-filter_complex",
      `[0:v]scale=1920:1080:flags=lanczos,format=yuv420p[v];[1:a]adelay=${Math.round(padBefore * 1000)}|${Math.round(padBefore * 1000)},apad=pad_dur=${padAfter}[a]`,
      "-map", "[v]",
      "-map", "[a]",
      "-t", String(totalDur),
      "-r", "30",
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "20",
      "-c:a", "aac",
      "-b:a", "128k",
      "-ar", "44100",
      "-ac", "2",
      seg,
    ]);
    segFiles.push(seg);
    cursor = Number((cursor + totalDur).toFixed(3));
    console.log(`  ✓ cue ${idx} (${c.shot}) — ${totalDur.toFixed(1)}s`);
  }
  chapterCues.push({ start: chStart, end: cursor, text: ch.title });
}

const concatList = path.join(TMP, "concat.txt");
fs.writeFileSync(concatList, segFiles.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n") + "\n", "utf8");

const outMp4 = path.join(OUT, "tutorial.mp4");
ffmpeg([
  "-f", "concat",
  "-safe", "0",
  "-i", concatList,
  "-c:v", "libx264",
  "-preset", "slow",
  "-crf", "21",
  "-pix_fmt", "yuv420p",
  "-c:a", "aac",
  "-b:a", "128k",
  "-movflags", "+faststart",
  outMp4,
]);

// Poster from jobs-overview.webp
ffmpeg([
  "-i", path.join(SHOTS, "jobs-overview.webp"),
  "-vf", "scale=1920:1080:flags=lanczos",
  "-q:v", "3",
  "-frames:v", "1",
  "-update", "1",
  path.join(OUT, "tutorial-poster.jpg"),
]);

writeVtt(path.join(OUT, "tutorial.vi.vtt"), viCues);
writeVtt(path.join(OUT, "tutorial.en.vtt"), enCues);
writeVtt(path.join(OUT, "tutorial.chapters.vtt"), chapterCues);

console.log(`[record-tutorial] DONE — ${outMp4} (${cursor.toFixed(1)}s, ${CHAPTERS.length} chapters, ${idx} cues)`);
