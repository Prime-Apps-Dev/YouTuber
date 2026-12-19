import { ipcRenderer, contextBridge } from 'electron';

contextBridge.exposeInMainWorld('electron', {
  scrapeUrl: (url: string) => ipcRenderer.invoke('scrape-url', url),
  scrapePlaylist: (url: string) => ipcRenderer.invoke('scrape-playlist', url),
  startDownloads: (tasks: any[]) => ipcRenderer.invoke('start-downloads', tasks),
  pauseDownload: (id: string) => ipcRenderer.invoke('pause-download', id),
  resumeDownload: (id: string) => ipcRenderer.invoke('resume-download', id),
  pauseAll: () => ipcRenderer.invoke('pause-all'),
  resumeAll: () => ipcRenderer.invoke('resume-all'),
  cancelDownload: (id: string) => ipcRenderer.invoke('cancel-download', id),
  clearCompleted: () => ipcRenderer.invoke('clear-completed'),
  clearAll: () => ipcRenderer.invoke('clear-all'),
  retryAllFailed: () => ipcRenderer.invoke('retry-all-failed'),
  clearYtdlpCache: () => ipcRenderer.invoke('clear-ytdlp-cache'),
  selectDownloadDirectory: () => ipcRenderer.invoke('select-download-directory'),
  openFile: (filePath: string) => ipcRenderer.invoke('open-file', filePath),
  showInFolder: (filePath: string) => ipcRenderer.invoke('show-in-folder', filePath),
  openExternalUrl: (url: string) => ipcRenderer.invoke('open-external-url', url),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: any) => ipcRenderer.invoke('save-settings', settings),
  checkTools: () => ipcRenderer.invoke('check-tools'),
  checkToolUpdates: () => ipcRenderer.invoke('check-tool-updates'),
  getDownloads: () => ipcRenderer.invoke('get-downloads'),
  syncDownloads: (tasks: any[]) => ipcRenderer.invoke('sync-downloads', tasks),

  installYtdlp: () => ipcRenderer.invoke('install-ytdlp'),
  installFfmpeg: () => ipcRenderer.invoke('install-ffmpeg'),
  installHomebrew: () => ipcRenderer.invoke('install-homebrew'),
  openSystemPrivacy: () => ipcRenderer.invoke('open-system-privacy'),

  youtubeAuthStatus: () => ipcRenderer.invoke('youtube-auth-status'),
  youtubeAuthLogin: () => ipcRenderer.invoke('youtube-auth-login'),
  youtubeAuthLogout: () => ipcRenderer.invoke('youtube-auth-logout'),

  onInstallLog: (callback: (log: string) => void) => {
    const listener = (_event: any, log: string) => callback(log);
    ipcRenderer.on('install-log', listener);
    return () => ipcRenderer.removeListener('install-log', listener);
  },

  onDownloadProgress: (callback: (task: any) => void) => {
    const listener = (_event: any, task: any) => callback(task);
    ipcRenderer.on('download-progress', listener);
    return () => ipcRenderer.removeListener('download-progress', listener);
  },

  onDownloadQueueUpdated: (callback: (tasks: any[]) => void) => {
    const listener = (_event: any, tasks: any[]) => callback(tasks);
    ipcRenderer.on('download-queue-updated', listener);
    return () => ipcRenderer.removeListener('download-queue-updated', listener);
  },

  onClipboardUrlDetected: (callback: (urls: string[]) => void) => {
    const listener = (_event: any, urls: string[]) => callback(urls);
    ipcRenderer.on('clipboard-url-detected', listener);
    return () => ipcRenderer.removeListener('clipboard-url-detected', listener);
  },
});
