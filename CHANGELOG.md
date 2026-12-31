# Changelog

## 2026-12-31 - Adopt shared ESLint config and lint:src

- Version: `2.1.48`
- Timestamp: 2026-12-31 14:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add eslint.config.js using createHubEslintConfig and lint:src script for P0008 src hygiene.

### Verification

- pnpm --dir Tool/P0008-Landing-Platform run lint:src (0 errors) + tsc exit 0

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `2.1.47`
- Timestamp: 2026-12-31 13:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `2.1.46`
- Timestamp: 2026-12-31 13:53 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `2.1.45`
- Timestamp: 2026-12-31 13:51 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `2.1.44`
- Timestamp: 2026-12-31 12:16 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-12-31 - Enforce SSOT HubBulkActionButton hint cards across landing screens

- Version: `2.1.43`
- Timestamp: 2026-12-31 12:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add rich SSOT hint cards to HubBulkActionButton controls in SectionsScreen, SitesScreen, and TemplatesScreen.

### Verification

- tsc --noEmit (0), hub-modal-chrome-gate (ok)

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `2.1.42`
- Timestamp: 2026-12-31 12:13 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `2.1.41`
- Timestamp: 2026-12-31 12:10 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `2.1.40`
- Timestamp: 2026-12-31 12:05 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-12-01 - Wire installHubChunkReloadGuard in SPA entrypoint

- Version: `2.1.39`
- Timestamp: 2026-12-01 16:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wire installHubChunkReloadGuard into client entry (and hubAppVersionPlugin on P0009) to satisfy verify-hub-perf-contract chunk-reload-guard-installed-in-entry.

### Verification

- verify-hub-perf-contract + tsc ok

---
## 2026-11-20 - Patch bump for completed agent task

- Version: `2.1.38`
- Timestamp: 2026-11-20 01:50 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-11-20 - Rebrand P0006-SITE videolab.infi28.com to Video Flow

- Version: `2.1.37`
- Timestamp: 2026-11-20 01:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Update sites/videolab config, landing, features, chapters, FAQ, and flowbite favicon to Video Flow with Google Flow & Muse AI Pool

### Verification

- deploy-lenovo-static P0006-SITE LIVE 6.1.284

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `2.1.36`
- Timestamp: 2026-11-17 21:14 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0008 task.

### Verification

- pending

---
## 2026-11-12 - Add --verify-live HTTP gate for download pages, videos, and GitHub releases in audit-sites.mjs

- Version: `2.1.35`
- Timestamp: 2026-11-12 20:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added static content/release.json validation and --verify-live HTTP checks for /intro/download/, /intro/video/tutorial.mp4, and GitHub Release .exe/latest.yml assets across all 5 desktop landing sites.

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs --verify-live

---
## 2026-11-12 - Sync all 5 desktop product releases & 5 tutorial videos in P0008 catalog

- Version: `2.1.34`
- Timestamp: 2026-11-12 19:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Synced release.json and tutorial video metadata across P0001, P0003, P0006, P0009, and P0010 on ldp.infi28.com.

### Verification

- audit-sites.mjs PASS

---
## 2026-11-12 - Record P0009 Auto Livestream 24/7 bilingual tutorial video & auto-sync remote video dir

- Version: `2.1.33`
- Timestamp: 2026-11-12 18:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added sites/livestream/content/narration.json and sites/livestream/capture/record-tutorial.mjs, recorded bilingual tutorial.mp4 + VI/EN/chapters WebVTT subtitles + poster, and updated deploy-lenovo-static.mjs to auto-include video/ when remote tutorial.mp4 is missing or size-mismatched.

### Verification

- audit-sites.mjs PASS (0 warnings)

---
## 2026-11-12 - Record P0003 Stealth Browser Console bilingual tutorial video

- Version: `2.1.32`
- Timestamp: 2026-11-12 16:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added sites/stealth/content/narration.json and sites/stealth/capture/record-tutorial.mjs, recorded 97.9s bilingual tutorial.mp4 + chapter MP4s + VI/EN/chapters WebVTT subtitles + poster.

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs PASS

---
## 2026-11-11 - Complete English WebVTT subtitles for Video Lab landing video and register P0008 Stealth browser smoke suite

- Version: `2.1.31`
- Timestamp: 2026-11-11 19:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 6 time-aligned English WebVTT subtitle tracks (tutorial + 5 chapters) for sites/videolab upgrading P0006-SITE to Ready (vi+en) with 0 audit warnings, and registered P0008 suite in hub-ui-browser-smoke.mjs and stealth-smoke-hub.mjs

### Verification

- audit-sites PASS (0 videolab warnings) + stealth-smoke-hub --code P0008 PASS + live deploy https://videolab.infi28.com/intro/ & https://ldp.infi28.com

---
## 2026-11-11 - Unify tts/ttsAuto ElevenLabs fallback and add site video coverage audit

- Version: `2.1.30`
- Timestamp: 2026-11-11 19:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added bidirectional edge-tts <-> ttsElevenLabs fallback (tts + ttsAuto) in engine/recorder/media.mjs, added tutorial video & bilingual WebVTT coverage audit in scripts/audit-sites.mjs and engine/catalog.mjs, and surfaced Video status column, filter, KPI, and rail facts in SitesScreen.

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs && pnpm --dir Tool/P0008-Landing-Platform run typecheck

---
## 2026-11-11 - Add bilingual narrated video tutorial for IDE Console (sites/ide-console)

- Version: `2.1.29`
- Timestamp: 2026-11-11 16:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added narration.json, record-tutorial.mjs, tutorial.mp4 + accounts/quota/sessions chapter videos, bilingual VI/EN WebVTT subtitles, chapter markers, and poster frame for P0010-SITE (ide.infi28.com/intro).

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs && node Tool/P0008-Landing-Platform/engine/build-site.mjs --site ide-console

---
## 2026-11-11 - Wire knip deadcode audit across Landing Platform admin and engine

- Version: `2.1.28`
- Timestamp: 2026-11-11 15:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add knip.json + deadcode script covering src/**, engine/**, sites/*/capture/*.mjs, and scripts/*.mjs.

### Verification

- pnpm run deadcode && pnpm run typecheck

---
## 2026-11-11 - Add sites/ide-console bilingual landing & illustrated guide for P0010 IDE Console

- Version: `2.1.27`
- Timestamp: 2026-11-11 14:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Created sites/ide-console (P0010-SITE -> https://ide.infi28.com/intro/) with VI+EN product guide, 6 real 1920x1080 @2x DPR Stealth screenshots, direct GitHub Release installer link, and P0008 catalog integration.

### Verification

- audit-sites.mjs PASS + build-site.mjs --site ide-console + build-home.mjs PASS

---
## 2026-11-11 - Sync companion landing sites & shared Hub-UI directory chrome

- Version: `2.1.26`
- Timestamp: 2026-11-11 04:21 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://ldp.infi28.com

### Changes

- Sync stealth/livestream/sync/videolab landing site assets, LdpDirectoryScreen section groups, and shared Hub-UI updates

### Verification

- tsc --noEmit && node scripts/audit-sites.mjs

---
## 2026-11-09 - Multi-tab leader election & visited-tab containment sync

- Version: `2.1.25`
- Timestamp: 2026-11-09 18:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync shared hub-ui and hub-identity multi-tab leader election and HubVisitedTabPanel content-visibility containment

### Verification

- verify-multi-tab-leader-ssot PASS

---
## 2026-11-09 - Perf: standardize Vite Chokidar runtime & sibling tool exclusions

- Version: `2.1.24`
- Timestamp: 2026-11-09 02:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Standardize Vite watch.ignored predicate and 30m idle/HMR guard via hubAppVersionPlugin.

### Verification

- node Tool/scripts/verify-vite-daemon-fleet-ssot.mjs

---
## 2026-11-04 - Search SSOT: accent-insensitive search for LdpDirectoryScreen

- Version: `2.1.23`
- Timestamp: 2026-11-04 01:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Use searchTextIncludes from @tool-workspace/hub-ui in LdpDirectoryScreen.

### Verification

- unit-tests

---
## 2026-11-03 - Canonicalize site.config.json origin to *.infi28.com and sync Stealth v9.2.144 release

- Version: `2.1.22`
- Timestamp: 2026-11-03 17:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated all P0008 site.config.json origin URLs to canonical *.infi28.com and synced stealth v9.2.144 release metadata.

### Verification

- node Tool/scripts/verify-deploy-ssot.mjs

---
## 2026-11-03 - Link @tool-workspace/hub-identity via workspace:* canonical junction

- Version: `2.1.21`
- Timestamp: 2026-11-03 05:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switched @tool-workspace/hub-identity from file: copy to workspace:@dev/hub-identity@* canonical symlink/junction.

### Verification

- node Tool/scripts/refresh-hub-ui-node-link.cjs --code P0008 + pnpm --dir Tool/P0008-Landing-Platform run typecheck

---
## 2026-11-03 - Link @tool-workspace/hub-ui via workspace:* canonical junction

- Version: `2.1.20`
- Timestamp: 2026-11-03 04:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switched @tool-workspace/hub-ui from physical .pnpm file: copy to workspace:* canonical symlink/junction (15/15 Hub-UI SSOT).

### Verification

- node Tool/scripts/refresh-hub-ui-node-link.cjs + pnpm --dir Tool/P0008-Landing-Platform run typecheck

---
## 2026-11-03 - Standardize Section directory cell typography & sync Vietnamese Inter SSOT

- Version: `2.1.19`
- Timestamp: 2026-11-03 04:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed font-mono override on section-directory-cells.tsx blocks column and synced self-hosted Inter vietnamese + latin-ext woff2 assets.

### Verification

- node Tool/scripts/hub-ui-body-font-weight-check.mjs --code P0008

---
## 2026-11-02 - Filter ElevenLabs TTS Pool to Free Accounts Only

- Version: `2.1.18`
- Timestamp: 2026-11-02 02:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated getElevenLabsPoolKeys in engine/recorder/media.mjs to strictly filter for tier=free and allow_ecosystem_pool!=false.

### Verification

- node --check Tool/P0008-Landing-Platform/engine/recorder/media.mjs

---
## 2026-10-31 - Declarative Micro-Guide CLI & ElevenLabs Pool TTS Integration

- Version: `2.1.17`
- Timestamp: 2026-10-31 02:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added ttsElevenLabs (backed by P0006/P0020 796-key pool with automatic failover and silence trimming) to engine/recorder/media.mjs and built scripts/build-micro-guide.mjs + specs/claude-org-id.guide.json to record real authenticated web apps via headless Stealth and mux multi-voice 15s micro-guides with P0001 sidechain BGM and UI click SFX.

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs

---
## 2026-10-30 - Recorder BGM sidechain ducking, click SFX & burned-in subtitles

- Version: `2.1.16`
- Timestamp: 2026-10-30 19:08 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added P0001 landing BGM asset (bgm-p0001.mp3), mixVideoWithBgmAndClicks with sidechain ducking and tactile UI click SFX in media.mjs, and bilingual burned-in subtitle bar ctx.sub(on, { text, en }) in overlay.mjs.

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs

---
## 2026-10-30 - Strict 2-row Mobile FilterBar SSOT (default 2 primary filters + Row 1 Search/Toolbar nowrap)

- Version: `2.1.15`
- Timestamp: 2026-10-30 06:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Keep Search and Toolbar on Row 1 on mobile and cap default unselected Row 2 filters to 2.

### Verification

- node Tool/scripts/smoke-hub-mobile-ui.mjs --code P0008 --scenario filterbar --json

---
## 2026-10-29 - Mobile FilterBar 2-row searchbar + distinct semantic filter icons

- Version: `2.1.14`
- Timestamp: 2026-10-29 22:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync Hub-UI mobile FilterBar 2-row search + Display icon row, hidden tab header meta, and distinct semantic filter trigger icons.

### Verification

- smoke-hub-mobile-ui P0008 filterbar

---
## 2026-10-29 - Mobile Filter & Display popover viewport clamping

- Version: `2.1.13`
- Timestamp: 2026-10-29 17:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Adopt @infi/hub-ui mobile popover clamping and flip-above positioning for 320x568 devices

### Verification

- node Tool/scripts/node-run.mjs Tool/scripts/smoke-hub-mobile-ui.mjs --code P0008 --scenario table-filter-popover --viewport 320x568

---
## 2026-10-29 - AppErrorBoundary HMR & popstate auto-recovery

- Version: `2.1.12`
- Timestamp: 2026-10-29 01:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added vite:afterUpdate, popstate, 800ms DEV auto-retry, Retry button, and recordHubCaughtBoundaryError telemetry to AppErrorBoundary.

### Verification

- vitest 15/15 PASS + verify-agent-docs-skills-ssot PASS

---
## 2026-10-29 - Capture real 2x WebP screenshots and deploy P0003-SITE & P0009-SITE to Lenovo

- Version: `2.1.11`
- Timestamp: 2026-10-29 01:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added capture.mjs and full VI/EN content for stealth (P0003-SITE) and livestream (P0009-SITE), provisioned Cloudflare Tunnel & Nginx, and deployed all sites.

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs

---
## 2026-10-29 - Add stealth (P0003-SITE) and livestream (P0009-SITE) landing sites

- Version: `2.1.10`
- Timestamp: 2026-10-29 00:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Scaffolded and configured sites/stealth (stealth.infi.io.vn) and sites/livestream (livestream.infi.io.vn) on P0008 Landing Platform with GitHub Release installer + SHA-256 sync.

### Verification

- audit-sites.mjs + build-all.mjs PASS (4 sites)

---
## 2026-10-29 - Sync manifest release asset & SHA-256 into P0008 landing sites

- Version: `2.1.9`
- Timestamp: 2026-10-29 00:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated engine/site.mjs and sections/download-hero/section.html to read release.latestPublished.asset (downloadUrl, size, sha256, feedUrl) from tool.manifest.json and render SHA-256 verification badge on download pages.

### Verification

- build-site.mjs --site sync & --site videolab PASS

---
## 2026-10-28 - Standardize LdpSidebar onto HubSidebarNavList SSOT

- Version: `2.1.8`
- Timestamp: 2026-10-28 21:09 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/P0008-Landing-Platform/releases/tag/v2.1.8

### Changes

- Migrated LdpSidebar from manual NAV_ITEMS.map to shared HubSidebarNavList + NAV_STRUCTURE

### Verification

- node Tool/scripts/smoke-hub-sidebar-subnav.mjs --static-only

---
## 2026-10-27 - Upgrade P0006 Video Lab landing page (Studio Loop FX, Reup, Smart Cut, Mixer, Encode, v6.1.84)

- Version: `2.1.7`
- Timestamp: 2026-10-27 19:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade sites/videolab to cover all 6 workspaces (Studio with 20-minute Loop FX & Ping-Pong motion, Reup AI downloader/transforms, Smart Cut 1-to-N, Mixer, Encode, System) with 19 steps, 7 chapters, 9 features, 6 FAQs, and real 3840x2160 WebP screenshots.

### Verification

- node scripts/audit-sites.mjs + node scripts/build-all.mjs

---
## 2026-10-27 - Google OAuth Privacy Policy & Terms of Service pages + footer links on sync site

- Version: `2.1.6`
- Timestamp: 2026-10-27 14:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add Privacy Policy (/intro/privacy/) and Terms of Service (/intro/terms/) pages with Google API Services User Data Policy Limited Use disclosure on sites/sync, and wire conditional legal footer links in engine/render.mjs.

### Verification

- node Tool/P0008-Landing-Platform/engine/build-site.mjs --site sync && curl -sI https://sync.infi.io.vn/intro/privacy/

---
## 2026-10-26 - Recapture P0001 Desk Console 2x WebP shots, 7-chapter tutorial video & Clips/Runners guide expansion

- Version: `2.1.5`
- Timestamp: 2026-10-26 20:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated sites/sync/capture/capture.mjs for unified P0001 Desk Console (:6010), recaptured 15 @2x WebP screenshots + og.png via Stealth headless pool, generated new 7-chapter tutorial.mp4 + VI/EN/Chapters VTTs, expanded chapters/steps/landing with Clips (Ctrl+Shift+Q) and Runners & PC Optimizer, and added sync-product-landing-site.mjs to auto-sync landing releases

### Verification

- node Tool/P0008-Landing-Platform/scripts/audit-sites.mjs && node Tool/P0008-Landing-Platform/scripts/build-all.mjs

---
## 2026-10-26 - Sync P0001 Desk Console (Folder Sync) & P0006 Video Lab landing sites and GitHub release auth

- Version: `2.1.4`
- Timestamp: 2026-10-26 19:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated sites/sync to P0001 (P0001-INTRO, tuanhoangfx/Desk-Console, Desk-Console-Setup.exe copy) and sites/videolab to P0006 (P0006-SITE), added GH token auth to engine/site.mjs latestRelease, and scoped localStorage release cache by repo in engine/client/motion.js.

### Verification

- audit-sites.mjs + verify-deploy-ssot.mjs + deploy-lenovo-static.mjs --code P0001-INTRO

---
## 2026-10-26 - Capture script P0006-Video-Lab ffmpeg path sync

- Version: `2.1.3`
- Timestamp: 2026-10-26 19:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated sites/sync/capture/capture.mjs to resolve ffmpeg from P0006-Video-Lab/worker/bin.

### Verification

- hub-ui-boot-check

---
## 2026-10-26 - Fix P0006-Video-Lab FFmpeg path in media.mjs + AppErrorBoundary deploy

- Version: `2.1.2`
- Timestamp: 2026-10-26 18:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Update engine/recorder/media.mjs FFmpeg path from P0010-Video-Lab to P0006-Video-Lab so build-home succeeds

### Verification

- node scripts/build-home.mjs

---
## 2026-10-26 - AppErrorBoundary + checkAndReloadIfBundleSkewed

- Version: `2.1.1`
- Timestamp: 2026-10-26 18:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wrap P0008 root in AppErrorBoundary with checkAndReloadIfBundleSkewed on uncaught render crash

### Verification

- node Tool/scripts/hub-ui-boot-check.mjs --code P0008

---
## 2026-10-24 - Hub-UI admin for ldp.infi.io.vn

- Version: `2.1.0`
- Type: Minor
- Timestamp: 2026-10-24T02:37:18.113Z
- Status: Verified

### Changes

- ldp.infi.io.vn is now a read-only Hub-UI management app (P0022/P0024 shell SSOT): sidebar, tab header with Session + version chip + Notify · Log · Settings, workspace footer, boot orb, display prefs.
- Screens Templates · Sections · Sites as split directories (FilterBar, KPI, table/cards, right rail); Sections rail shows the live engine preview; Templates rail shows the page → section chain; Sites rail shows og image + language URLs.
- System screen: shared HubSystemParamsScreen + Platform section + empty Design Template.
- engine/catalog.mjs writes dist/catalog.json (derived from the files) instead of a hand-styled HTML page; preview sample = the most complete site on the template.
- scripts/build-home.mjs builds catalog → release notes → admin into one dist/ with the app-version meta.

## 2026-10-24 - Landing Platform v2

- Version: `2.0.0`
- Type: Major
- Status: Verified

### Changes

- Replaced the v1 React COD landing + admin (removed; backup `Tool/.trash/P0008-Landing-Platform-2026-10-24.tgz`) with a static multi-site engine.
- Engine extracted from the P0010 Video Lab site: build-time rendering, guided tour, section rail, ⌘K search, VI/EN with Cloudflare-trace default language, screencast tutorial recorder.
- Template `product-guide`: one HTML per page for every language; product copy in `content/landing.json`.
- First site `videolab` (P0010-SITE → videolab.infi.io.vn/intro/); ldp.infi.io.vn now lists all sites.
- Gate `scripts/audit-sites.mjs`; scaffold `scripts/new-site.mjs`.
