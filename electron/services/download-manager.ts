import { spawn, exec, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import https from 'https';
import http from 'http';
import { BrowserWindow, app, Notification, shell } from 'electron';
import { DownloadTask, DownloadStats } from '../../src/types/download';
import { detectTools } from './tool-detector';
import { formatBytes } from './link-scraper';
import {
  buildStrategyCascade,
  isAntiBotOrFormatError,
  formatUserFriendlyYtDlpError,
  buildVideoDownloadArgs,
  buildAudioDownloadArgs,
  buildOutputBaseTemplate,
  isYouTubeUrl,
} from './ytdlp-strategies';
import { getEffectiveCookieFilePath } from './youtube-auth';
import { AppSettings, defaultSettings } from '../../src/types/settings';

/**
 * Sanitizes string for safe filename across all OSes.
 */
function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').trim();
}

export class DownloadManager {
  private queue: DownloadTask[] = [];
  private activeProcesses = new Map<string, ChildProcess>();
  private lastProgressEmit = new Map<string, number>();
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private mainWindow: BrowserWindow | null = null;
  private settings: AppSettings = { ...defaultSettings };
  private storageFilePath: string | null = null;

  constructor(window: BrowserWindow | null, storageFilePath?: string) {
    this.mainWindow = window;
    if (storageFilePath) {
      this.storageFilePath = storageFilePath;
      this.loadPersistedQueue();
    }
  }

  public getActiveDownloadCount(): number {
    return this.queue.filter((t) => t.status === 'downloading' || t.status === 'processing').length;
  }

  public shutdown() {
    for (const [id, child] of this.activeProcesses.entries()) {
      try {
        child.kill('SIGTERM');
      } catch {}
      this.activeProcesses.delete(id);
    }
    for (const task of this.queue) {
      if (task.status === 'downloading' || task.status === 'processing') {
        task.status = 'paused';
        task.downloadSpeed = '0 KB/s';
      }
    }
    this.persistQueueSync();
  }

  private loadPersistedQueue() {
    if (!this.storageFilePath) return;
    try {
      if (fs.existsSync(this.storageFilePath)) {
        const data = JSON.parse(fs.readFileSync(this.storageFilePath, 'utf-8'));
        if (Array.isArray(data)) {
          this.queue = data.map((t: DownloadTask) => {
            if (t.status === 'downloading' || t.status === 'processing') {
              return { ...t, status: 'paused', downloadSpeed: '0 KB/s' };
            }
            return t;
          });
        }
      }
    } catch {}
  }

  private persistQueue() {
    if (!this.storageFilePath) return;
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      if (!this.storageFilePath) return;
      const snapshot = JSON.stringify(this.queue);
      void fs.promises.writeFile(this.storageFilePath, snapshot, 'utf-8').catch(() => {});
    }, 250);
  }

  private persistQueueSync() {
    if (!this.storageFilePath) return;
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    try {
      fs.writeFileSync(this.storageFilePath, JSON.stringify(this.queue), 'utf-8');
    } catch {}
  }

  public setWindow(window: BrowserWindow | null) {
    this.mainWindow = window;
  }

  public updateSettings(newSettings: Partial<AppSettings>) {
    this.settings = { ...this.settings, ...newSettings };
    this.processQueue();
  }

  public getSettings(): AppSettings {
    return this.settings;
  }

  public getTasks(): DownloadTask[] {
    return this.queue;
  }

  public syncTasks(tasks: DownloadTask[]) {
    const existingIds = new Set(this.queue.map(t => t.id));
    let hasChanges = false;
    for (const t of tasks) {
      if (!existingIds.has(t.id)) {
        this.queue.push(t);
        hasChanges = true;
      }
    }
    if (hasChanges) {
      this.persistQueue();
      this.notifyQueueUpdate();
    }
  }

  public addTasks(tasks: DownloadTask[]) {
    for (const t of tasks) {
      this.queue.push(t);
    }
    this.notifyQueueUpdate();
    this.processQueue();
  }

  public pauseTask(id: string) {
    const task = this.queue.find(t => t.id === id);
    if (!task) return;

    const child = this.activeProcesses.get(id);
    if (child) {
      child.kill('SIGINT');
      this.activeProcesses.delete(id);
    }

    task.status = 'paused';
    task.downloadSpeed = '0 KB/s';
    this.notifyTaskProgress(task);
    this.processQueue();
  }

  public resumeTask(id: string) {
    const task = this.queue.find(t => t.id === id);
    if (!task || (task.status !== 'paused' && task.status !== 'error')) return;

    task.status = 'queued';
    task.errorMessage = undefined;
    task.downloadSpeed = 'В очереди...';
    this.notifyTaskProgress(task);
    this.processQueue();
  }

  public retryAllFailed() {
    let hasChanges = false;
    for (const task of this.queue) {
      if (task.status === 'error') {
        task.status = 'queued';
        task.errorMessage = undefined;
        task.downloadSpeed = 'В очереди...';
        this.notifyTaskProgress(task);
        hasChanges = true;
      }
    }
    if (hasChanges) {
      this.processQueue();
    }
  }

  public pauseAll() {
    for (const [id, child] of this.activeProcesses.entries()) {
      try {
        child.kill('SIGINT');
      } catch {}
      this.activeProcesses.delete(id);
    }
    let hasChanges = false;
    for (const task of this.queue) {
      if (task.status === 'downloading' || task.status === 'processing' || task.status === 'queued') {
        task.status = 'paused';
        task.downloadSpeed = '0 KB/s';
        hasChanges = true;
      }
    }
    if (hasChanges) {
      this.notifyQueueUpdate();
    }
  }

  public resumeAll() {
    let hasChanges = false;
    for (const task of this.queue) {
      if (task.status === 'paused') {
        task.status = 'queued';
        task.errorMessage = undefined;
        task.downloadSpeed = 'В очереди...';
        hasChanges = true;
      }
    }
    if (hasChanges) {
      this.notifyQueueUpdate();
      this.processQueue();
    }
  }

  public cancelTask(id: string) {
    const taskIndex = this.queue.findIndex(t => t.id === id);
    if (taskIndex === -1) return;

    const child = this.activeProcesses.get(id);
    if (child) {
      child.kill('SIGTERM');
      this.activeProcesses.delete(id);
    }

    this.queue.splice(taskIndex, 1);
    this.notifyQueueUpdate();
    this.processQueue();
  }

  public clearCompleted() {
    this.queue = this.queue.filter(t => t.status !== 'completed' && t.status !== 'error' && t.status !== 'cancelled');
    this.notifyQueueUpdate();
  }

  public clearAll() {
    for (const [, child] of this.activeProcesses.entries()) {
      try {
        child.kill('SIGTERM');
      } catch {}
    }
    this.activeProcesses.clear();
    this.queue = [];
    this.notifyQueueUpdate();
  }

  private notifyQueueUpdate() {
    this.persistQueue();
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('download-queue-updated', this.queue);
    }
    this.updateDockAndProgress();
  }

  private notifyTaskProgress(task: DownloadTask) {
    const isImmediate =
      task.status === 'completed' ||
      task.status === 'error' ||
      task.status === 'paused' ||
      task.status === 'cancelled' ||
      task.status === 'processing' ||
      task.status === 'queued';

    const now = Date.now();
    const lastEmit = this.lastProgressEmit.get(task.id) || 0;
    if (!isImmediate && now - lastEmit < 150) {
      return;
    }

    if (task.status === 'completed' || task.status === 'error' || task.status === 'cancelled') {
      this.lastProgressEmit.delete(task.id);
    } else {
      this.lastProgressEmit.set(task.id, now);
    }

    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('download-progress', task);
    }
    if (task.status === 'completed' || task.status === 'error' || task.status === 'paused' || task.status === 'cancelled') {
      this.persistQueue();
    }
    this.updateDockAndProgress();
  }

  private updateDockAndProgress() {
    const inFlight = this.queue.filter(
      (t) => t.status === 'downloading' || t.status === 'processing' || t.status === 'queued'
    );
    if (inFlight.length > 0) {
      const sum = inFlight.reduce((acc, t) => acc + (t.progressPercent || 0), 0);
      const avgProgress = sum / (inFlight.length * 100);
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.setProgressBar(Math.min(Math.max(avgProgress, 0.02), 1));
      }
      if (app?.dock) {
        app.dock.setBadge(String(inFlight.length));
      }
    } else {
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.setProgressBar(-1);
      }
      if (app?.dock) {
        app.dock.setBadge('');
      }
    }
  }

  private sendCompletionNotification(task: DownloadTask) {
    if (this.settings.enableNativeNotifications === false || !Notification.isSupported()) return;
    try {
      const notif = new Notification({
        title: 'Загрузка завершена',
        body: `${task.title} (${task.categoryLabel})`,
        silent: false,
      });
      notif.on('click', () => {
        if (task.destinationPath && fs.existsSync(task.destinationPath)) {
          shell.showItemInFolder(task.destinationPath);
        }
      });
      notif.show();
    } catch {}
  }

  private processQueue() {
    const activeCount = Array.from(this.activeProcesses.keys()).length;
    const maxConcurrent = this.settings.maxConcurrentDownloads || 3;

    if (activeCount >= maxConcurrent) return;

    const pendingTasks = this.queue.filter(t => t.status === 'queued');
    const availableSlots = maxConcurrent - activeCount;

    for (let i = 0; i < Math.min(availableSlots, pendingTasks.length); i++) {
      const task = pendingTasks[i];
      this.startTask(task);
    }

    if (activeCount === 0 && pendingTasks.length === 0 && this.queue.length > 0) {
      this.checkSleepOnComplete();
    }
  }

  private checkSleepOnComplete() {
    if (!this.settings.sleepOnComplete) return;
    this.settings.sleepOnComplete = false;
    try {
      exec('pmset sleepnow');
    } catch {}
  }

  private async startTask(task: DownloadTask) {
    const homeDownloads = process.env.HOME ? path.join(process.env.HOME, 'Downloads') : '';
    const fallbackDir = homeDownloads ? path.join(homeDownloads, 'Youtuber') : './downloads';
    let outDir = task.customOutputDir || this.settings.downloadDirectory || fallbackDir;
    if (this.settings.organizeByChannel && task.channel) {
      outDir = path.join(outDir, sanitizeFilename(task.channel));
    }
    if (!fs.existsSync(outDir)) {
      try {
        fs.mkdirSync(outDir, { recursive: true });
      } catch (err: any) {
        task.status = 'error';
        task.errorMessage = `Не удалось создать папку загрузки: ${err.message}`;
        this.notifyTaskProgress(task);
        return;
      }
    }

    task.status = 'downloading';
    task.startedAt = Date.now();
    this.notifyTaskProgress(task);

    // Immediate handler for description
    if (task.category === 'description') {
      this.saveDescriptionTask(task, outDir);
      return;
    }

    // Handler for thumbnail
    if (task.category === 'thumbnail') {
      this.saveThumbnailTask(task, outDir);
      return;
    }

    // yt-dlp spawn handler for video, audio, subtitles
    this.spawnYtDlpDownload(task, outDir);
  }

  private saveDescriptionTask(task: DownloadTask, outDir: string) {
    try {
      const baseTitle = this.settings.cleanFilenames
        ? sanitizeFilename(task.title)
        : `${sanitizeFilename(task.title)} [${task.packageId}]`;
      const filename = `${baseTitle}_description.txt`;
      const filePath = path.join(outDir, filename);

      const content = [
        `Заголовок: ${task.title}`,
        `Канал: ${task.channel}`,
        `Ссылка: ${task.url}`,
        `ID видео: ${task.packageId}`,
        `Дата сохранения: ${new Date().toLocaleString('ru-RU')}`,
        '='.repeat(60),
        '',
        task.formatDetail || '',
      ].join('\n');

      fs.writeFileSync(filePath, content, 'utf-8');

      task.destinationPath = filePath;
      task.destinationFilename = filename;
      task.status = 'completed';
      task.progressPercent = 100;
      task.completedAt = Date.now();
      task.downloadSpeed = 'Готово';
      task.eta = '00:00';
      this.notifyTaskProgress(task);
      this.processQueue();
    } catch (err: any) {
      task.status = 'error';
      task.errorMessage = `Ошибка сохранения описания: ${err.message}`;
      this.notifyTaskProgress(task);
      this.processQueue();
    }
  }

  private saveThumbnailTask(task: DownloadTask, outDir: string) {
    const baseTitle = this.settings.cleanFilenames
      ? sanitizeFilename(task.title)
      : `${sanitizeFilename(task.title)} [${task.packageId}]`;
    const filename = `${baseTitle}_cover.jpg`;
    const filePath = path.join(outDir, filename);

    const failThumb = (msg: string) => {
      fs.unlink(filePath, () => {});
      task.status = 'error';
      task.errorMessage = msg;
      this.notifyTaskProgress(task);
      this.processQueue();
    };

    const downloadWithRedirects = (targetUrl: string, redirectsLeft = 5) => {
      const client = targetUrl.startsWith('https') ? https : http;
      client.get(targetUrl, (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          downloadWithRedirects(res.headers.location, redirectsLeft - 1);
          return;
        }

        if (res.statusCode !== 200) {
          res.resume();
          failThumb(`HTTP error ${res.statusCode} при скачивании обложки`);
          return;
        }

        const fileStream = fs.createWriteStream(filePath);
        res.pipe(fileStream);

        fileStream.on('finish', () => {
          fileStream.close();
          task.destinationPath = filePath;
          task.destinationFilename = filename;
          task.status = 'completed';
          task.progressPercent = 100;
          task.completedAt = Date.now();
          task.downloadSpeed = 'Готово';
          task.eta = '00:00';
          this.notifyTaskProgress(task);
          this.processQueue();
        });

        fileStream.on('error', (err) => {
          fileStream.close();
          failThumb(`Ошибка записи обложки: ${err.message}`);
        });
      }).on('error', (err) => {
        failThumb(`Ошибка загрузки обложки: ${err.message}`);
      });
    };

    downloadWithRedirects(task.thumbnailUrl);
  }

  private getSafeUserDataDir(): string | undefined {
    try {
      return app?.getPath?.('userData');
    } catch {
      return undefined;
    }
  }

  private spawnYtDlpDownload(task: DownloadTask, outDir: string, strategyIndex = 0) {
    const userDataDir = this.getSafeUserDataDir();
    const tools = detectTools(this.settings.ytdlpCustomPath, this.settings.ffmpegCustomPath, userDataDir, { includeVersions: false });
    if (!tools.isYtdlpAvailable) {
      task.status = 'error';
      task.errorMessage = 'yt-dlp не найден. Проверьте путь в настройках.';
      this.notifyTaskProgress(task);
      this.processQueue();
      return;
    }

    const yt = isYouTubeUrl(task.url);
    const internalCookieFile = yt ? getEffectiveCookieFilePath(userDataDir) : null;
    const strategies = buildStrategyCascade({
      browserForCookies: this.settings.browserForCookies,
      internalCookieFile,
      nodePath: tools.nodePath,
      isYouTube: yt,
    });
    const strategy = strategies[strategyIndex] || strategies[strategies.length - 1];

    const fragments = this.settings.concurrentFragments || 6;
    const progressTemplate = 'DOWNLOAD_PROGRESS:%(progress._percent_str)s|%(progress._speed_str)s|%(progress._eta_str)s|%(progress._downloaded_bytes_str)s|%(progress._total_bytes_str)s';

    const args: string[] = [
      '--newline',
      '--progress-template', progressTemplate,
      '--print', 'after_move:FINAL_FILEPATH:%(filepath)s',
      '--concurrent-fragments', String(fragments),
      '--no-playlist',
      '--no-warnings',
      ...strategy.args,
    ];

    if (tools.ffmpegPath) {
      args.push('--ffmpeg-location', tools.ffmpegPath);
    }

    if (this.settings.speedLimit && this.settings.speedLimit > 0) {
      args.push('--limit-rate', `${this.settings.speedLimit}M`);
    }

    if (task.timeRange && (task.timeRange.start || task.timeRange.end)) {
      const start = task.timeRange.start?.trim() || '00:00:00';
      const end = task.timeRange.end?.trim() || 'inf';
      args.push('--download-sections', `*${start}-${end}`, '--force-keyframes-at-cuts');
    }

    const baseOutputTemplate = buildOutputBaseTemplate(outDir, task.timeRange, this.settings.cleanFilenames);

    // Category 1: VIDEO (Combines selected video with Apple-compatible AAC or best audio)
    if (task.category === 'video') {
      args.push(...buildVideoDownloadArgs(task.formatDetail, this.settings.appleCompatibleMp4 ?? true));
      args.push('-o', `${baseOutputTemplate}.%(ext)s`);
    }
    // Category 2: AUDIO (Honors exact selected audio formatId and target container)
    else if (task.category === 'audio') {
      args.push(...buildAudioDownloadArgs(task.formatDetail, this.settings.defaultAudioFormat || 'mp3-320'));
      args.push('-o', `${baseOutputTemplate}.%(ext)s`);
    } 
    // Category 3: SUBTITLES
    else if (task.category === 'subtitles') {
      const subLangs = task.formatDetail || 'ru,en';
      args.push(
        '--skip-download',
        '--write-subs',
        '--write-auto-subs',
        '--sub-lang', subLangs,
        '--sub-format', 'srt',
        '--convert-subs', 'srt',
        '-o', baseOutputTemplate
      );
    }

    args.push(task.url);

    const child = spawn(tools.ytdlpPath, args, {
      windowsHide: true,
      env: { ...process.env, PATH: `${process.env.PATH}:/opt/homebrew/bin:/usr/local/bin:/usr/bin` },
    });

    this.activeProcesses.set(task.id, child);

    child.stdout.on('data', (chunk) => {
      const lines = chunk.toString().split('\n');
      for (const line of lines) {
        if (line.includes('DOWNLOAD_PROGRESS:')) {
          this.parseProgressLine(task, line);
        } else if (line.includes('FINAL_FILEPATH:')) {
          const finalPath = line.split('FINAL_FILEPATH:')[1]?.trim();
          if (finalPath && finalPath !== 'NA') {
            task.destinationPath = finalPath;
            task.destinationFilename = path.basename(finalPath);
          }
        } else if (line.includes('[Merger]') || line.includes('[ExtractAudio]')) {
          task.status = 'processing';
          task.downloadSpeed = 'Склейка / Обработка...';
          this.notifyTaskProgress(task);
        } else if (line.includes('[download] Destination:')) {
          const match = line.match(/Destination:\s*(.+)$/);
          if (match && match[1]) {
            task.destinationPath = match[1].trim();
            task.destinationFilename = path.basename(task.destinationPath);
          }
        }
      }
    });

    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('close', (code) => {
      this.activeProcesses.delete(task.id);

      if (code === 0) {
        task.status = 'completed';
        task.progressPercent = 100;
        task.downloadSpeed = 'Завершено';
        task.eta = '00:00';
        task.completedAt = Date.now();
        if (!task.destinationFilename) {
          task.destinationFilename = `${sanitizeFilename(task.title)} [${task.packageId}]`;
          task.destinationPath = path.join(outDir, task.destinationFilename);
        }
        try {
          if (task.destinationPath && fs.existsSync(task.destinationPath)) {
            const stat = fs.statSync(task.destinationPath);
            if (stat.size > 0) {
              task.downloadedBytes = stat.size;
              task.totalBytes = stat.size;
              const exactFormatted = formatBytes(stat.size, false);
              task.downloadedFormatted = exactFormatted;
              task.totalFormatted = exactFormatted;
            }
          }
        } catch {
          // Fallback to progress template metrics if file system check fails
        }
        this.notifyTaskProgress(task);
        if (task.category === 'video' || task.category === 'audio') {
          this.sendCompletionNotification(task);
        }
      } else if (task.status !== 'paused' && task.status !== 'cancelled') {
        // Automatic multi-stage cascade fallback for anti-bot, 403, cookie locks, or format errors
        const nextStrategy = strategies[strategyIndex + 1];
        if (
          nextStrategy &&
          (isAntiBotOrFormatError(stderr) || strategy.name.startsWith('browser-'))
        ) {
          task.downloadSpeed = `${nextStrategy.label}...`;
          this.notifyTaskProgress(task);
          this.spawnYtDlpDownload(task, outDir, strategyIndex + 1);
          return;
        }

        task.status = 'error';
        task.errorMessage = formatUserFriendlyYtDlpError(stderr || `Процесс завершился с кодом ${code}`);
        this.notifyTaskProgress(task);
      }

      this.processQueue();
    });

    child.on('error', (err) => {
      this.activeProcesses.delete(task.id);
      task.status = 'error';
      task.errorMessage = `Сбой запуска процесса: ${err.message}`;
      this.notifyTaskProgress(task);
      this.processQueue();
    });
  }

  private parseProgressLine(task: DownloadTask, line: string) {
    const raw = line.replace('DOWNLOAD_PROGRESS:', '').trim();
    const [pctStr, speedStr, etaStr, dlStr, totStr] = raw.split('|');

    if (pctStr) {
      const cleaned = parseFloat(pctStr.replace('%', '').trim());
      if (!isNaN(cleaned)) task.progressPercent = cleaned;
    }
    if (speedStr && speedStr.trim() !== 'NA') {
      task.downloadSpeed = speedStr.trim();
    }
    if (etaStr && etaStr.trim() !== 'NA') {
      task.eta = etaStr.trim();
    }
    if (dlStr && dlStr.trim() !== 'NA') {
      task.downloadedFormatted = dlStr.trim();
    }
    if (totStr && totStr.trim() !== 'NA') {
      task.totalFormatted = totStr.trim();
    }

    this.notifyTaskProgress(task);
  }
}
