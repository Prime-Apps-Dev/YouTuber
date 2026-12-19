export interface AppSettings {
  downloadDirectory: string;
  maxConcurrentDownloads: number; // 1 to 8, default: 3
  concurrentFragments: number; // 1 to 16, default: 6
  defaultVideoRes: string; // "best", "2160p", "1440p", "1080p", "720p"
  defaultAudioFormat: 'mp3-320' | 'mp3-256' | 'm4a-best' | 'opus-best' | 'flac';
  preferSrtSubtitles: boolean;
  saveDescriptionAsText: boolean;
  ytdlpCustomPath: string;
  ffmpegCustomPath: string;
  browserForCookies?: 'chrome' | 'brave' | 'edge' | 'firefox' | 'safari' | 'none';
  autoClipboardWatch?: boolean;
  autoStartDownloads?: boolean;
  speedLimit?: number; // 0 = unlimited, in MB/s
  organizeByChannel?: boolean;
  enableNativeNotifications?: boolean;
  sleepOnComplete?: boolean;
  appleCompatibleMp4?: boolean;
  cleanFilenames?: boolean;
  theme?: 'dark' | 'light' | 'system';
}

export const defaultSettings: AppSettings = {
  downloadDirectory: '', // Populated by Electron via app.getPath('downloads')
  maxConcurrentDownloads: 3,
  concurrentFragments: 6,
  defaultVideoRes: '1080p',
  defaultAudioFormat: 'mp3-320',
  preferSrtSubtitles: true,
  saveDescriptionAsText: true,
  ytdlpCustomPath: '',
  ffmpegCustomPath: '',
  browserForCookies: 'none',
  autoClipboardWatch: true,
  autoStartDownloads: false,
  speedLimit: 0,
  organizeByChannel: false,
  enableNativeNotifications: true,
  sleepOnComplete: false,
  appleCompatibleMp4: true,
  cleanFilenames: false,
  theme: 'dark',
};
