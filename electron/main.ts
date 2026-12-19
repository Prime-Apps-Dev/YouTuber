import { app, BrowserWindow, ipcMain, dialog, shell, clipboard } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { scrapeYouTubeUrl, scrapePlaylistUrls } from './services/link-scraper';
import { DownloadManager } from './services/download-manager';
import { detectTools, invalidateToolsCache } from './services/tool-detector';
import {
  installYtDlpBinary,
  installFfmpegBinary,
  installFfmpegBrew,
  installHomebrewInTerminal,
  openSystemPrivacySettings,
  checkYtDlpLatestVersion,
} from './services/tool-installer';
import {
  getEffectiveCookieFilePath,
  refreshVisitorCookies,
  openInAppYouTubeLogin,
  getInAppAuthStatus,
  clearInAppAuth,
} from './services/youtube-auth';
import { AppSettings, defaultSettings } from '../src/types/settings';
import { extractSupportedUrls } from '../src/store/urlUtils';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.DIST = path.join(__dirname, '../dist');
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, '../public');

let mainWindow: BrowserWindow | null = null;
let downloadManager: DownloadManager | null = null;
let ipcHandlersRegistered = false;
let isQuitting = false;
let clipboardTimer: ReturnType<typeof setInterval> | null = null;
let lastClipboardText = '';

function startClipboardWatcher() {
  if (clipboardTimer) return;
  try {
    lastClipboardText = clipboard.readText().trim();
  } catch {
    lastClipboardText = '';
  }

  clipboardTimer = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const settings = downloadManager?.getSettings();
    if (!settings?.autoClipboardWatch) return;

    let current = '';
    try {
      current = clipboard.readText().trim();
    } catch {
      return;
    }

    if (!current || current === lastClipboardText) return;
    lastClipboardText = current;

    const urls = extractSupportedUrls(current);
    if (urls.length > 0) {
      mainWindow.webContents.send('clipboard-url-detected', urls);
    }
  }, 250);
}

function stopClipboardWatcher() {
  if (clipboardTimer) {
    clearInterval(clipboardTimer);
    clipboardTimer = null;
  }
}

const settingsPath = path.join(app.getPath('userData'), 'youtuber-settings.json');
const downloadsPath = path.join(app.getPath('userData'), 'youtuber-downloads.json');

function getDefaultDownloadDir(): string {
  const downloads = app.getPath('downloads');
  const candidateUpper = path.join(downloads, 'YouTuber');
  const candidateLower = path.join(downloads, 'Youtuber');
  const targetDir = fs.existsSync(candidateUpper) ? candidateUpper : candidateLower;
  try {
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
  } catch (err) {
    console.error('Failed to create default downloads directory:', err);
  }
  return targetDir;
}

function loadPersistedSettings(): AppSettings {
  const defaultDir = getDefaultDownloadDir();
  try {
    if (fs.existsSync(settingsPath)) {
      const data = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
      const downloadDirectory =
        !data.downloadDirectory || data.downloadDirectory === app.getPath('downloads')
          ? defaultDir
          : data.downloadDirectory;

      try {
        if (!fs.existsSync(downloadDirectory)) {
          fs.mkdirSync(downloadDirectory, { recursive: true });
        }
      } catch {}

      return { ...defaultSettings, ...data, downloadDirectory };
    }
  } catch {}
  return {
    ...defaultSettings,
    downloadDirectory: defaultDir,
  };
}

function persistSettings(settings: AppSettings) {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
  } catch {}
}

function createWindow() {
  const savedSettings = loadPersistedSettings();
  persistSettings(savedSettings);

  const initialBg = savedSettings.theme === 'light' ? '#ffffff' : '#09090b';

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: initialBg,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  if (!downloadManager) {
    downloadManager = new DownloadManager(mainWindow, downloadsPath);
    downloadManager.updateSettings(savedSettings);
  } else {
    downloadManager.setWindow(mainWindow);
  }

  if (!ipcHandlersRegistered) {
    setupIpcHandlers(savedSettings);
    ipcHandlersRegistered = true;
    startClipboardWatcher();
    // Level 2: Non-blocking background visitor cookie warm-up (zero external browser)
    void refreshVisitorCookies(app.getPath('userData'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    downloadManager?.setWindow(null);
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const distDir = process.env.DIST || path.join(__dirname, '../dist');
    mainWindow.loadFile(path.join(distDir, 'index.html'));
  }
}

function setupIpcHandlers(initialSettings: AppSettings) {
  const userDataDir = app.getPath('userData');

  // Scraper
  ipcMain.handle('scrape-url', async (_event, url: string) => {
    const settings = downloadManager?.getSettings() || initialSettings;
    const cookieFile = getEffectiveCookieFilePath(userDataDir);
    return await scrapeYouTubeUrl(
      url,
      settings.ytdlpCustomPath,
      settings.browserForCookies,
      userDataDir,
      cookieFile
    );
  });

  ipcMain.handle('scrape-playlist', async (_event, url: string) => {
    const settings = downloadManager?.getSettings() || initialSettings;
    const cookieFile = getEffectiveCookieFilePath(userDataDir);
    return await scrapePlaylistUrls(
      url,
      settings.ytdlpCustomPath,
      settings.browserForCookies,
      userDataDir,
      cookieFile
    );
  });

  // Built-in In-App YouTube Auth (Level 4)
  ipcMain.handle('youtube-auth-status', () => {
    return getInAppAuthStatus(userDataDir);
  });

  ipcMain.handle('youtube-auth-login', async () => {
    return await openInAppYouTubeLogin(mainWindow, userDataDir);
  });

  ipcMain.handle('youtube-auth-logout', async () => {
    return await clearInAppAuth(userDataDir);
  });

  // Downloads
  ipcMain.handle('get-downloads', () => {
    return downloadManager?.getTasks() || [];
  });

  ipcMain.handle('sync-downloads', (_event, tasks: any[]) => {
    downloadManager?.syncTasks(tasks);
    return true;
  });

  ipcMain.handle('start-downloads', (_event, tasks: any[]) => {
    downloadManager?.addTasks(tasks);
    return true;
  });

  ipcMain.handle('pause-download', (_event, id: string) => {
    downloadManager?.pauseTask(id);
    return true;
  });

  ipcMain.handle('resume-download', (_event, id: string) => {
    downloadManager?.resumeTask(id);
    return true;
  });

  ipcMain.handle('pause-all', () => {
    downloadManager?.pauseAll();
    return true;
  });

  ipcMain.handle('resume-all', () => {
    downloadManager?.resumeAll();
    return true;
  });

  ipcMain.handle('cancel-download', (_event, id: string) => {
    downloadManager?.cancelTask(id);
    return true;
  });

  ipcMain.handle('clear-completed', () => {
    downloadManager?.clearCompleted();
    return true;
  });

  ipcMain.handle('clear-all', () => {
    downloadManager?.clearAll();
    return true;
  });

  ipcMain.handle('retry-all-failed', () => {
    downloadManager?.retryAllFailed();
    return true;
  });

  ipcMain.handle('clear-ytdlp-cache', async () => {
    const s = downloadManager?.getSettings() || initialSettings;
    const tools = detectTools(s.ytdlpCustomPath, s.ffmpegCustomPath, app.getPath('userData'));
    if (tools.ytdlpPath) {
      try {
        const { execSync } = await import('child_process');
        execSync(`"${tools.ytdlpPath}" --rm-cache-dir`);
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
    return { success: false, error: 'yt-dlp не найден' };
  });

  // Filesystem actions
  ipcMain.handle('select-download-directory', async () => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Выберите папку для сохранения файлов',
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: downloadManager?.getSettings().downloadDirectory || getDefaultDownloadDir(),
    });
    if (!result.canceled && result.filePaths.length > 0) {
      return result.filePaths[0];
    }
    return null;
  });

  ipcMain.handle('open-file', async (_event, filePath: string) => {
    if (filePath && fs.existsSync(filePath)) {
      return await shell.openPath(filePath);
    }
    return 'Файл не найден';
  });

  ipcMain.handle('open-external-url', async (_event, url: string) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
      return true;
    }
    return false;
  });

  ipcMain.handle('show-in-folder', (_event, filePath: string) => {
    if (filePath && fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
      return true;
    }
    // Fallback: open folder directly
    const dir = path.dirname(filePath);
    if (fs.existsSync(dir)) {
      shell.openPath(dir);
      return true;
    }
    return false;
  });

  // Settings & System Tools
  ipcMain.handle('get-settings', () => {
    return downloadManager?.getSettings() || initialSettings;
  });

  ipcMain.handle('save-settings', (_event, newSettings: AppSettings) => {
    const prev = downloadManager?.getSettings();
    if (
      prev &&
      (prev.ytdlpCustomPath !== newSettings.ytdlpCustomPath ||
        prev.ffmpegCustomPath !== newSettings.ffmpegCustomPath)
    ) {
      invalidateToolsCache();
    }
    persistSettings(newSettings);
    downloadManager?.updateSettings(newSettings);
    return true;
  });

  // Tool installation & permissions
  ipcMain.handle('install-ytdlp', async () => {
    const res = await installYtDlpBinary(app.getPath('userData'), (log) => {
      mainWindow?.webContents.send('install-log', log);
    });
    if (res.success && res.path) {
      invalidateToolsCache();
      const current = downloadManager?.getSettings() || initialSettings;
      const updated = { ...current, ytdlpCustomPath: res.path };
      persistSettings(updated);
      downloadManager?.updateSettings(updated);
    }
    return res;
  });

  ipcMain.handle('install-ffmpeg', async () => {
    const res = await installFfmpegBinary(app.getPath('userData'), (log) => {
      mainWindow?.webContents.send('install-log', log);
    });
    if (res.success && res.path) {
      invalidateToolsCache();
      const current = downloadManager?.getSettings() || initialSettings;
      const updated = { ...current, ffmpegCustomPath: res.path };
      persistSettings(updated);
      downloadManager?.updateSettings(updated);
    }
    return res;
  });

  ipcMain.handle('install-homebrew', async () => {
    return await installHomebrewInTerminal();
  });

  ipcMain.handle('open-system-privacy', () => {
    openSystemPrivacySettings();
    return true;
  });

  ipcMain.handle('check-tools', () => {
    const s = downloadManager?.getSettings() || initialSettings;
    return detectTools(s.ytdlpCustomPath, s.ffmpegCustomPath, app.getPath('userData'), {
      includeVersions: true,
      forceRefresh: true,
    });
  });

  ipcMain.handle('check-tool-updates', async () => {
    const s = downloadManager?.getSettings() || initialSettings;
    const tools = detectTools(s.ytdlpCustomPath, s.ffmpegCustomPath, app.getPath('userData'));
    try {
      const latestYtDlp = await checkYtDlpLatestVersion();
      if (latestYtDlp && tools.ytdlpVersion && latestYtDlp !== tools.ytdlpVersion) {
        return {
          hasUpdate: true,
          tool: 'yt-dlp',
          currentVersion: tools.ytdlpVersion,
          latestVersion: latestYtDlp,
        };
      }
    } catch {}
    return {
      hasUpdate: false,
      tool: 'yt-dlp',
      currentVersion: tools.ytdlpVersion,
    };
  });
}

app.whenReady().then(createWindow);

app.on('before-quit', (event) => {
  if (isQuitting) return;
  const activeCount = downloadManager?.getActiveDownloadCount() || 0;
  if (activeCount > 0) {
    event.preventDefault();
    const choice = dialog.showMessageBoxSync({
      type: 'warning',
      buttons: ['Отмена', 'Закрыть и приостановить'],
      defaultId: 0,
      cancelId: 0,
      title: 'Идут активные загрузки',
      message: `Сейчас скачивается файлов: ${activeCount}. Вы действительно хотите закрыть YouTuber?`,
      detail: 'Активные загрузки будут поставлены на паузу, и вы сможете продолжить их при следующем запуске.',
    });
    if (choice === 1) {
      isQuitting = true;
      stopClipboardWatcher();
      downloadManager?.shutdown();
      app.quit();
    }
    return;
  }
  isQuitting = true;
  stopClipboardWatcher();
  downloadManager?.shutdown();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
