# COMPONENTS.md — Component Registry

> ⚠️ **MANDATORY FOR AI AGENTS:** CHECK THIS REGISTRY BEFORE CREATING ANY NEW COMPONENT.  
> If a component exists → reuse it. If not found → create it and register it here.

**Status values:** `stable` | `in-progress` | `deprecated` | `needs-review`

---

## 1. Modals & Drawers

| Component | Path | Props / Purpose | Status | Updated |
| :--- | :--- | :--- | :--- | :--- |
| `Modal` | `src/shared/ui/Modal.tsx` | `isOpen`, `onClose`, `title`, `children` — Base centered dialog | stable | 2026-10-09 |
| `SetupWizardModal` | `src/features/onboarding/SetupWizardModal.tsx` | `isOpen`, `onClose` — First-launch dependency & cookies assistant | stable | 2026-10-22 |
| `BulkImportModal` | `src/features/grabber/BulkImportModal.tsx` | `isOpen`, `onClose`, `onImport` — Multiline bulk YouTube link importer | stable | 2026-11-10 |
| `PlaylistPromptModal` | `src/features/grabber/PlaylistPromptModal.tsx` | `isOpen`, `url`, `onClose`, `onSelectSingle`, `onSelectPlaylist` — Prompt for YouTube playlists | stable | 2026-11-09 |
| `SpringSheet` | `src/shared/ui/SpringSheet.tsx` | Bottom drawer with swipe-down dismiss and spring physics | stable | 2026-10-09 |

---

## 2. Buttons & Inputs

| Component | Path | Props / Purpose | Status | Updated |
| :--- | :--- | :--- | :--- | :--- |
| `Button` | `src/shared/ui/Button.tsx` | `variant`, `size`, `isLoading`, `leftIcon`, `children` | stable | 2026-10-09 |
| `Input` | `src/shared/ui/Input.tsx` | `label`, `error`, `icon`, `value`, `onChange` | stable | 2026-10-09 |
| `TimeRangeInput` | `src/features/grabber/TimeRangeInput.tsx` | `initialStart`, `initialEnd`, `durationFormatted`, `onSave` — Timecode section trimmer | stable | 2026-11-10 |
| `CrawlQueueList` | `src/features/grabber/CrawlQueueList.tsx` | `queue`, `onRetry`, `onRemove`, `onClear` — Crawling queue card | stable | 2026-11-10 |
| `GrabberTableRow` | `src/features/grabber/GrabberTableRow.tsx` | `pkg`, `isExpanded`, `onToggleExpand`, `onReparse` — 64px Toggle List row with right-aligned badges | stable | 2026-11-24 |
| `GrabberCrawlRow` | `src/features/grabber/GrabberCrawlRow.tsx` | `item`, `mode` (`table` \| `cards`), `onRetry`, `onRemove` — Inline loading/error row/card | stable | 2026-11-24 |
| `GrabberTableView` | `src/features/grabber/GrabberTableView.tsx` | `packages`, `expandedPackageIds` — Hierarchical table view for LinkGrabber | stable | 2026-11-10 |
| `GrabberToolbar` | `src/features/grabber/GrabberToolbar.tsx` | Unified toolbar with view toggle, tri-state format/quality menu, search, re-parse all, and download summary | stable | 2026-11-24 |
| `YouTubeAuthSection` | `src/features/settings/YouTubeAuthSection.tsx` | Zero-Browser In-App YouTube authentication section in Settings | stable | 2026-11-19 |
| `SortDropdown` | `src/shared/ui/SortDropdown.tsx` | `options`, `value`, `onChange` — Tactile sort selector | stable | 2026-10-09 |

---

## 3. Feedback & Status Badges

| Component | Path | Props / Purpose | Status | Updated |
| :--- | :--- | :--- | :--- | :--- |
| `Badge` | `src/shared/ui/Badge.tsx` | `variant` (`success`, `warning`, `danger`, `info`) | stable | 2026-10-09 |
| `ToolUpdateNotification` | `src/features/updater/ToolUpdateNotification.tsx` | Bottom-right floating card for 1-click yt-dlp updates | stable | 2026-11-09 |
| `Skeleton` | `src/shared/ui/Skeleton.tsx` | Content placeholder loading pulse | stable | 2026-10-09 |

| `Card` | `src/shared/ui/Card.tsx` | Карточка контента с дизайн-токенами скруглений и бордеров | stable | 2026-10-09 |
| `Checkbox` | `src/shared/ui/Checkbox.tsx` | Auto-registered component | stable | 2026-10-17 |
| `ProgressBar` | `src/shared/ui/ProgressBar.tsx` | Auto-registered component | stable | 2026-10-17 |
| `Select` | `src/shared/ui/Select.tsx` | Auto-registered component | stable | 2026-10-17 |

| `Slider` | `src/shared/ui/Slider.tsx` | Auto-registered component | stable | 2026-10-17 |

| `Portal` | `src/shared/ui/Portal.tsx` | Auto-registered component | stable | 2026-10-17 |
