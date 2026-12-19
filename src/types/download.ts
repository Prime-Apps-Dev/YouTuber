import { DownloadCategory } from './grabber';

export type DownloadStatus = 
  | 'queued' 
  | 'downloading' 
  | 'processing' 
  | 'completed' 
  | 'paused' 
  | 'error' 
  | 'cancelled';

export interface DownloadTask {
  id: string; // Unique task id
  packageId: string; // Parent YouTube video ID
  url: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  category: DownloadCategory;
  categoryLabel: string; // e.g. "Видео 1080p (MP4+Аудио)", "Аудио MP3 320k (Opus)", "Субтитры (RU, EN)"
  formatDetail?: string; // Quality/codec string
  destinationPath: string;
  destinationFilename: string;
  customOutputDir?: string; // Optional per-batch override directory

  timeRange?: {
    start?: string;
    end?: string;
  };

  status: DownloadStatus;
  progressPercent: number; // 0 to 100
  downloadSpeed: string; // e.g. "12.4 MB/s"
  eta: string; // e.g. "00:45"
  downloadedBytes: number;
  totalBytes: number;
  downloadedFormatted: string; // e.g. "45.2 MB"
  totalFormatted: string; // e.g. "120.0 MB"

  errorMessage?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
}

export interface DownloadStats {
  activeCount: number;
  queuedCount: number;
  completedCount: number;
  failedCount: number;
  totalSpeed: string;
}
