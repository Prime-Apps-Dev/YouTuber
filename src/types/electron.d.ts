import { GrabberPackage } from './grabber';
import { DownloadTask } from './download';
import { AppSettings } from './settings';

export interface DetectedToolsInfo {
  ytdlpPath: string;
  ffmpegPath: string;
  nodePath: string;
  isYtdlpAvailable: boolean;
  isFfmpegAvailable: boolean;
  isNodeAvailable?: boolean;
  isBrewAvailable?: boolean;
  ytdlpVersion?: string;
  ffmpegVersion?: string;
  nodeVersion?: string;
}

export interface ToolUpdateStatus {
  hasUpdate: boolean;
  tool: 'yt-dlp' | 'ffmpeg';
  currentVersion?: string;
  latestVersion?: string;
  error?: string;
}

export interface ElectronAPI {
  scrapeUrl: (url: string) => Promise<GrabberPackage>;
  scrapePlaylist: (url: string) => Promise<{ title: string; urls: string[]; total: number }>;
  startDownloads: (tasks: DownloadTask[]) => Promise<boolean>;
  pauseDownload: (id: string) => Promise<boolean>;
  resumeDownload: (id: string) => Promise<boolean>;
  pauseAll?: () => Promise<boolean>;
  resumeAll?: () => Promise<boolean>;
  cancelDownload: (id: string) => Promise<boolean>;
  clearCompleted: () => Promise<boolean>;
  clearAll: () => Promise<boolean>;
  retryAllFailed: () => Promise<boolean>;
  clearYtdlpCache: () => Promise<{ success: boolean; error?: string }>;
  selectDownloadDirectory: () => Promise<string | null>;
  openFile: (filePath: string) => Promise<string>;
  showInFolder: (filePath: string) => Promise<boolean>;
  openExternalUrl?: (url: string) => Promise<boolean>;
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: AppSettings) => Promise<boolean>;
  checkTools: () => Promise<DetectedToolsInfo>;
  checkToolUpdates: () => Promise<ToolUpdateStatus>;
  getDownloads: () => Promise<DownloadTask[]>;
  syncDownloads: (tasks: DownloadTask[]) => Promise<boolean>;

  installYtdlp: () => Promise<{ success: boolean; path?: string; error?: string }>;
  installFfmpeg: () => Promise<{ success: boolean; error?: string }>;
  installHomebrew: () => Promise<{ success: boolean; error?: string }>;
  openSystemPrivacy: () => Promise<void>;
  onInstallLog: (callback: (log: string) => void) => () => void;

  youtubeAuthStatus?: () => Promise<{ isAuthenticated: boolean; hasVisitorCookies: boolean }>;
  youtubeAuthLogin?: () => Promise<{ authenticated: boolean; cancelled?: boolean; error?: string }>;
  youtubeAuthLogout?: () => Promise<boolean>;

  onDownloadProgress: (callback: (task: DownloadTask) => void) => () => void;
  onDownloadQueueUpdated: (callback: (tasks: DownloadTask[]) => void) => () => void;
  onClipboardUrlDetected?: (callback: (urls: string[]) => void) => () => void;
}

declare global {
  interface Window {
    electron?: ElectronAPI;
  }
}
