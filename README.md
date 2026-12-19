# 🚀 YouTuber — Desktop YouTube Downloader

Desktop Electron application for downloading YouTube media based on `yt-dlp` and `ffmpeg`, built with the proven **JDownloader 2 LinkGrabber** architecture and **Ekklesienter** design system tokens.

---

## ✨ Features

- **JDownloader 2 LinkGrabber Workflow**:
  - Paste any YouTube link (video, shorts, playlist).
  - Deep crawl inspects all available formats, resolutions, audio streams, codecs, subtitles, and thumbnails.
  - Interactive stream selection before downloading.
- **Dynamic Item-Consumption Lifecycle**:
  - Downloaded items vanish from the LinkGrabber package and transition to the Downloader queue.
  - If only Audio was downloaded, Video, Subtitles, Description, and Thumbnail remain available in LinkGrabber.
  - When all items in a package are downloaded, the entire video card migrates to Downloader.
- **5 Independent Download Categories**:
  1. 🎬 **Видео (со звуком)**: Always includes audio! Automatically merged via `ffmpeg` across all resolutions (8K, 4K, 1440p, 1080p, 720p, 480p, 360p).
  2. 🎵 **Аудио**: Independent audio extraction with explicit codec & bitrate selection (MP3 320k CBR, MP3 256k, Opus original, M4A/AAC, FLAC, WAV).
  3. 📝 **Субтитры**: Author and auto-generated captions (.srt / .vtt) with language selection.
  4. 📄 **Описание**: Full video description, chapters, and metadata saved as formatted `.txt`.
  5. 🖼️ **Обложка**: Maximum resolution video thumbnail (.jpg / .webp).
- **Multi-Threaded / Accelerated Engine**:
  - Configurable parallel package downloads (1 to 8 concurrent tasks).
  - Multi-fragment download acceleration (`--concurrent-fragments 4-16` per file).
  - Real-time download progress, throughput speed (MB/s), ETA, and pause/resume/cancel.
- **Ekklesienter Design System**:
  - Strict minimum 48px height (`h-12`) for all input fields and interactive buttons.
  - Dark mode aesthetic (`#09090b` / `bg-zinc-950`) with canonical Apple squircles (`rounded-xl` / `rounded-2xl`).
  - Integrated with **AI Yak Harness** safety & verification gates.

---

## 🛠️ Quick Start

```bash
# Install dependencies
npm install

# Run application in development mode (Electron + React Vite hot-reload)
npm run dev

# Run automated tests
npm test

# Build production bundle
npm run build
```
