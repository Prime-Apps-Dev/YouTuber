# D-06: Hierarchical Table (Toggle List) & Dual-Theme Architecture Doctrine

## Status
Accepted

## Date
2026-11-10

## Context
When loading multiple video URLs or entire YouTube playlists, rendering fully-expanded card surfaces (~400px each) resulted in extreme vertical scrolling where only 1.5–2 videos fit on screen at a time. Users required a high-density, compact view that could display 10–15 videos simultaneously while allowing on-demand drill-down into streams (video, audio, subtitles, description, thumbnail, timecode). Furthermore, users required complete light theme support with a 1-click theme switch and system preference alignment.

## Decision
1. **Hierarchical Table with Toggle List (`GrabberTableRow.tsx` & `GrabberTableView.tsx`):**
   - **64px Summary Row (`h-16`):** Displays whole-video checkbox, 48px collapse/expand button, mini-thumbnail (48×32), title & channel, stream badges, and 48px action buttons (Download & Delete).
   - **8px Inset Boundary (`p-2`):** 64px row height minus 2×8px vertical padding creates a mathematically exact 48px button height (`h-12`), adhering strictly to touch target standards.
   - **Toggle List Body:** Expanding a row mounts `<PackageItemRow>`, enabling checkboxes for individual streams, resolution/codec selects, and timecode trimming.
   - **View Mode Switcher:** LinkGrabber toolbar provides a 1-click toggle between "Таблица" (default) and "Карточки", with "Свернуть все" / "Развернуть все".
2. **Dual-Theme Engine (Dark / Light / System):**
   - Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));`.
   - Theme persisted in `AppSettings.theme`.
   - 1-click Sun/Moon toggle button in application header.
   - High-contrast color tokens and component surfaces across `Card`, `Badge`, `Input`, `Select`, `Checkbox`, `Header`, and `DownloaderView`.
3. **Component Budget Hygiene:**
   - Isolated `CrawlQueueList.tsx`, `GrabberTableRow.tsx`, and `GrabberTableView.tsx`, keeping all components well under the 500 lines emergency ceiling.

## Key Invariants
- **48px Minimum Touch Target:** All interactive buttons inside rows maintain `h-12` (48px) height with 8px margin.
- **Strict Vector Icons:** Zero raw emojis in JSX; only `lucide-react` icons.
- **Anti-Test Tampering:** All previous unit tests remain intact and passing.

## Consequences
- **Positive:**
  - 10–15 videos visible simultaneously without scrolling.
  - Seamless toggle between compact overview and deep stream configuration.
  - Pristine legibility across dark and light environments.
- **Negative / Trade-offs:**
  - UI state must synchronize `expandedPackageIds` across batch operations.

