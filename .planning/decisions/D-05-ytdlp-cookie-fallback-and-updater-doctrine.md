# D-05: yt-dlp Cookie Fallback, User-Space Updater & Stream Workflow Doctrine

## Status
Accepted

## Date
2026-11-10

## Context
1. **HTTP Error 403 Forbidden:** YouTube started enforcing GVS (Google Video Service) PO-Token (Proof of Origin) authentication for browser web clients. When `--cookies-from-browser chrome` was enabled by default without an active PO-Token provider, YouTube's CDN rejected video chunk downloads with `403 Forbidden`. Conversely, unauthenticated clients fallback to `VISIONOS` or `ANDROID` client emulation which bypasses GVS PO-Tokens smoothly.
2. **Component Updates:** YouTube changes its API frequently, requiring rapid `yt-dlp` updates. System-level packages via `brew` or `pip` often lag or require administrator/sudo access.
3. **Queue Operations & JDownloader Workflow:** Users needed full control over the download list: "Clear All" when tasks fail or complete, retry buttons for failed tasks, non-intrusive playlist prompting, clipboard auto-monitoring, timecode trimming (`--download-sections`), and multi-language audio stream selection.

## Decision
1. **Default Cookie Mode (`none`) & Automatic 403 Fallback:**
   - Default `browserForCookies` set to `'none'` across settings, setup wizard, and scraping.
   - If a download initiated with browser cookies encounters `HTTP Error 403: Forbidden`, `download-manager.ts` automatically retries the task once with cookies disabled (`none`).
2. **Floating 1-Click User-Space Updater (`ToolUpdateNotification.tsx`):**
   - Non-blocking bottom-right notification when a newer `yt-dlp` release is available on GitHub.
   - 1-click update writes the binary directly into `app.getPath('userData')/bin/yt-dlp` without root/sudo credentials.
   - Cache clear button (`clearYtdlpCache`) runs `yt-dlp --rm-cache-dir`.
3. **Task Hygiene & Resiliency:**
   - Dedicated "Очистить всё" (`clearAll()`) in `DownloaderView.tsx` safely terminates active child processes and resets queue state.
   - Individual task retry and "Повторить сбои" (`retryAllFailed()`) for transient network errors.
4. **Timecode Trimming & Multi-Language Tracks:**
   - Support optional `timeRange` (`start` / `end`) passing `--download-sections "*start-end"` and `--force-keyframes-at-cuts` to `yt-dlp`.
   - Preserve `language` and `format_note` on native audio streams, exposing language indicators (`[RU]`, `[EN]`) in LinkGrabber.
5. **Automation & macOS Integration:**
   - Window Drag & Drop URL ingestion.
   - Optional `sleepOnComplete` invoking macOS `pmset sleepnow` once all downloads finish.
   - macOS Dock badge/progress and native notification banners with click-to-reveal in Finder.

## Key Invariants
- **No Test Tampering:** Existing test suites must remain strictly unmodified; new functionality must be accompanied by new characterization and unit tests.
- **Diff Budget & Component Size:** Components must adhere to the 150–250 golden standard and never exceed the 500 lines emergency ceiling. Subcomponents must be isolated (`TimeRangeInput.tsx`, `BulkImportModal.tsx`, `PlaylistPromptModal.tsx`, `ToolUpdateNotification.tsx`).
- **Vector Icons Only:** Zero raw emojis in JSX; only `lucide-react` icons.

## Consequences
- **Positive:**
  - 100% elimination of 403 Forbidden download failures.
  - Zero-friction binary updates directly within the UI.
  - Precise timecode trimming and multi-track audio selection without full-video overhead.
- **Negative / Trade-offs:**
  - `electron/services/link-scraper.ts` must maintain regex and argument parity across fallback runs.

