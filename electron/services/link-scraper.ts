import { spawn } from 'child_process';
import { detectTools } from './tool-detector';
import { buildStrategyCascade, isAntiBotOrFormatError, isYouTubeUrl } from './ytdlp-strategies';
import { GrabberPackage, VideoFormatOption, AudioFormatOption, SubtitleOption, ThumbnailOption } from '../../src/types/grabber';

/**
 * Helper to format seconds into HH:MM:SS or MM:SS
 */
function formatDuration(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format bytes to readable string (KB, MB, GB), optionally prefixing with '~'
 */
export function formatBytes(bytes?: number, isApprox = false): string {
  if (!bytes || bytes <= 0) return 'н/д';
  const prefix = isApprox ? '~' : '';
  if (bytes < 1024 * 1024) return `${prefix}${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${prefix}${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${prefix}${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Standard YouTube encoding target bitrates (in kbps) used as benchmark fallback
 */
function getTypicalBitrate(height: number, fps: number): number {
  const isHighFps = fps >= 50;
  if (height >= 4320) return isHighFps ? 45000 : 35000;
  if (height >= 2160) return isHighFps ? 25000 : 18000;
  if (height >= 1440) return isHighFps ? 14000 : 9000;
  if (height >= 1080) return isHighFps ? 5500 : 3500;
  if (height >= 720) return isHighFps ? 3000 : 1800;
  if (height >= 480) return 1000;
  if (height >= 360) return 600;
  if (height >= 240) return 350;
  return 200;
}

/**
 * Scrapes YouTube link using a multi-stage automatic anti-bot cascade
 * and decomposes it into the 5 distinct categories.
 */
export async function scrapeYouTubeUrl(
  url: string,
  customYtdlp?: string,
  browserForCookies: string = 'none',
  userDataDir?: string,
  internalCookieFile?: string | null
): Promise<GrabberPackage> {
  const tools = detectTools(customYtdlp, undefined, userDataDir, { includeVersions: false });
  if (!tools.isYtdlpAvailable) {
    throw new Error('yt-dlp не найден в системе. Установите yt-dlp или укажите путь в настройках.');
  }

  const runSpawn = (args: string[]): Promise<string> => {
    return new Promise<string>((resolve, reject) => {
      const child = spawn(tools.ytdlpPath, args, {
        windowsHide: true,
        env: {
          ...process.env,
          PATH: `${process.env.PATH}:/opt/homebrew/bin:/usr/local/bin:/usr/bin`,
        },
      });

      let stdoutData = '';
      let stderrData = '';

      child.stdout.on('data', (chunk) => {
        stdoutData += chunk.toString();
      });

      child.stderr.on('data', (chunk) => {
        stderrData += chunk.toString();
      });

      child.on('close', (code) => {
        if (code === 0 && stdoutData.trim()) {
          resolve(stdoutData);
        } else {
          const errorMsg = stderrData.trim() || `yt-dlp завершился с кодом ${code}`;
          reject(new Error(errorMsg));
        }
      });

      child.on('error', (err) => {
        reject(new Error(`Не удалось запустить yt-dlp: ${err.message}`));
      });
    });
  };

  const yt = isYouTubeUrl(url);
  const strategies = buildStrategyCascade({
    browserForCookies,
    internalCookieFile: yt ? internalCookieFile : null,
    nodePath: tools.nodePath,
    isYouTube: yt,
  });

  const baseArgs = ['--dump-single-json', '--no-playlist', '--no-warnings'];
  let rawJson = '';
  let lastError: Error | null = null;

  for (let i = 0; i < strategies.length; i++) {
    const strategy = strategies[i];
    try {
      rawJson = await runSpawn([...baseArgs, ...strategy.args, url]);
      lastError = null;
      break;
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const isLast = i === strategies.length - 1;
      if (isLast) break;
      // Retry through cascade if anti-bot/cookie/format error, or if external browser failed
      if (isAntiBotOrFormatError(lastError.message) || strategy.name.startsWith('browser-')) {
        continue;
      }
      break;
    }
  }

  if (lastError || !rawJson) {
    throw lastError || new Error('Не удалось получить метаданные видео');
  }

  try {
    const parsed = JSON.parse(rawJson);
    return parseYtDlpOutput(parsed, url);
  } catch (err: any) {
    throw new Error(`Ошибка разбора метаданных YouTube: ${err?.message || 'некорректный JSON'}`);
  }
}

export function parseYtDlpOutput(info: any, originalUrl: string): GrabberPackage {
  const id = info.id || `video-${Date.now()}`;
  const title = info.title || 'Без названия';
  const channel = info.uploader || info.channel || 'Неизвестный канал';
  const duration = info.duration || 0;
  const rawFormats: any[] = Array.isArray(info.formats) ? info.formats : [];

  // --- 1. VIDEO (Always includes audio!) ---
  interface VideoCandidate extends VideoFormatOption {
    _fps: number;
    _isHttps: boolean;
    _bitrate: number;
  }
  const heightMap = new Map<number, VideoCandidate>();
  const bestAudio = rawFormats
    .filter(f => f.acodec !== 'none' && f.vcodec === 'none')
    .sort((a, b) => (b.tbr || b.abr || 0) - (a.tbr || a.abr || 0))[0];

  const audioBytes = bestAudio?.filesize || bestAudio?.filesize_approx ||
    (duration > 0 ? Math.round(((bestAudio?.abr || bestAudio?.tbr || 128) * 1000 * duration) / 8) : 0);

  for (const f of rawFormats) {
    const height = f.height;
    if (!height || height < 144) continue;

    const fps = f.fps || 30;
    const isHttps = f.protocol === 'https' || (typeof f.url === 'string' && f.url.startsWith('https://'));
    const bitrate = f.vbr || f.tbr || getTypicalBitrate(height, fps);
    const existing = heightMap.get(height);

    // Quality selection:
    // 1. Higher FPS wins (e.g. 60fps > 30fps)
    // 2. Same FPS: prefer HTTPS direct streams over m3u8_native (which often lack sizes)
    // 3. Same protocol: prefer stream with higher bitrate
    let shouldReplace = false;
    if (!existing) {
      shouldReplace = true;
    } else if (fps > existing._fps) {
      shouldReplace = true;
    } else if (fps === existing._fps) {
      if (isHttps && !existing._isHttps) {
        shouldReplace = true;
      } else if (isHttps === existing._isHttps && bitrate > existing._bitrate) {
        shouldReplace = true;
      }
    }

    if (shouldReplace) {
      let resolutionLabel = `${height}p`;
      if (height >= 4320) resolutionLabel = `8K (${height}p)`;
      else if (height >= 2160) resolutionLabel = `4K (${height}p)`;
      else if (height >= 1440) resolutionLabel = `2K (${height}p)`;
      else if (height >= 1080) resolutionLabel = `1080p Full HD`;
      else if (height >= 720) resolutionLabel = `720p HD`;

      if (fps >= 50) resolutionLabel += ` ${fps}fps`;

      let videoStreamBytes = f.filesize || f.filesize_approx;
      if (!videoStreamBytes && duration > 0) {
        const vbr = f.vbr || (f.tbr ? (f.acodec === 'none' ? f.tbr : Math.max(f.tbr - 128, 100)) : getTypicalBitrate(height, fps));
        videoStreamBytes = Math.round((vbr * 1000 * duration) / 8);
      }

      const approxSize = (videoStreamBytes || 0) + audioBytes;

      heightMap.set(height, {
        formatId: f.format_id,
        resolution: resolutionLabel,
        height,
        width: f.width,
        fps,
        vcodec: f.vcodec,
        ext: 'mp4',
        filesizeApprox: approxSize > 0 ? approxSize : undefined,
        filesizeFormatted: formatBytes(approxSize, true),
        isHdr: f.dynamic_range === 'HDR',
        _fps: fps,
        _isHttps: isHttps,
        _bitrate: bitrate,
      });
    }
  }

  const videoOptions: VideoFormatOption[] = Array.from(heightMap.values())
    .map(({ _fps, _isHttps, _bitrate, ...cleanOption }) => cleanOption)
    .sort((a, b) => b.height - a.height);

  // --- 2. AUDIO (With explicit codec and bitrate) ---
  const audioOptions: AudioFormatOption[] = [
    {
      formatId: 'mp3-320',
      codec: 'mp3',
      bitrate: 320,
      bitrateFormatted: '320 kbps (CBR High)',
      ext: 'mp3',
      filesizeApprox: duration ? Math.round((320 * 1000 * duration) / 8) : undefined,
      filesizeFormatted: duration ? formatBytes(Math.round((320 * 1000 * duration) / 8), true) : 'н/д',
    },
    {
      formatId: 'mp3-256',
      codec: 'mp3',
      bitrate: 256,
      bitrateFormatted: '256 kbps (VBR Standard)',
      ext: 'mp3',
      filesizeApprox: duration ? Math.round((256 * 1000 * duration) / 8) : undefined,
      filesizeFormatted: duration ? formatBytes(Math.round((256 * 1000 * duration) / 8), true) : 'н/д',
    },
    {
      formatId: 'mp3-192',
      codec: 'mp3',
      bitrate: 192,
      bitrateFormatted: '192 kbps (Compact)',
      ext: 'mp3',
      filesizeApprox: duration ? Math.round((192 * 1000 * duration) / 8) : undefined,
      filesizeFormatted: duration ? formatBytes(Math.round((192 * 1000 * duration) / 8), true) : 'н/д',
    },
  ];

  // Also include native streams found in YouTube formats
  const nativeAudios = rawFormats.filter(f => f.acodec !== 'none' && f.vcodec === 'none');
  for (const na of nativeAudios) {
    const abr = Math.round(na.abr || na.tbr || 128);
    const codecName = na.acodec ? na.acodec.split('.')[0] : 'aac';
    const isOpus = codecName.toLowerCase().includes('opus');
    const isAac = codecName.toLowerCase().includes('mp4a') || codecName.toLowerCase().includes('aac');

    const ext = isOpus ? 'opus' : (isAac ? 'm4a' : 'm4a');
    const nativeApprox = na.filesize || na.filesize_approx ||
      (duration > 0 ? Math.round((abr * 1000 * duration) / 8) : undefined);

    const lang = na.language ? na.language.toUpperCase() : undefined;
    const langPrefix = lang ? `[${lang}] ` : '';
    const noteSuffix = na.format_note ? ` • ${na.format_note}` : '';

    audioOptions.push({
      formatId: na.format_id,
      codec: codecName,
      bitrate: abr,
      bitrateFormatted: `${langPrefix}${abr} kbps (Оригинал ${codecName}${noteSuffix})`,
      ext,
      filesizeApprox: nativeApprox,
      filesizeFormatted: formatBytes(nativeApprox, true),
      language: na.language,
      formatNote: na.format_note,
    });
  }

  // --- 3. SUBTITLES ---
  const subtitleOptions: SubtitleOption[] = [];
  const subs = info.subtitles || {};
  const autoSubs = info.automatic_captions || {};

  const addedLangs = new Set<string>();

  // Author subtitles first
  for (const [langCode, formats] of Object.entries(subs)) {
    if (addedLangs.has(langCode)) continue;
    const formatArr = formats as any[];
    const srtOrVtt = formatArr.find(f => f.ext === 'srt' || f.ext === 'vtt') || formatArr[0];
    if (srtOrVtt) {
      addedLangs.add(langCode);
      subtitleOptions.push({
        languageCode: langCode,
        languageName: getLanguageLabel(langCode),
        isAutoGenerated: false,
        url: srtOrVtt.url,
        ext: 'srt',
      });
    }
  }

  // Common auto-subtitles (RU, EN, etc.)
  const priorityAutoLangs = ['ru', 'en', 'uk', 'es', 'de', 'fr'];
  for (const langCode of priorityAutoLangs) {
    if (addedLangs.has(langCode) && autoSubs[langCode]) continue;
    const formats = autoSubs[langCode];
    if (formats && Array.isArray(formats)) {
      const srtOrVtt = formats.find((f: any) => f.ext === 'srt' || f.ext === 'vtt') || formats[0];
      if (srtOrVtt) {
        addedLangs.add(langCode);
        subtitleOptions.push({
          languageCode: langCode,
          languageName: `${getLanguageLabel(langCode)} (авто)`,
          isAutoGenerated: true,
          url: srtOrVtt.url,
          ext: 'srt',
        });
      }
    }
  }

  // --- 4. DESCRIPTION ---
  const descriptionText = info.description || '';
  const chapters = Array.isArray(info.chapters) ? info.chapters.length : 0;
  const descriptionOption = {
    text: descriptionText,
    charCount: descriptionText.length,
    chaptersCount: chapters,
  };

  // --- 5. THUMBNAIL ---
  const thumbs: any[] = Array.isArray(info.thumbnails) ? info.thumbnails : [];
  const bestThumb = thumbs.sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
  const thumbnailOption: ThumbnailOption = {
    url: bestThumb?.url || info.thumbnail || '',
    resolution: bestThumb?.width && bestThumb?.height ? `${bestThumb.width}x${bestThumb.height}` : 'Максимальное',
    width: bestThumb?.width || 1280,
    height: bestThumb?.height || 720,
    ext: 'jpg',
  };

  return {
    id,
    url: originalUrl,
    title,
    channel,
    channelUrl: info.channel_url || info.uploader_url,
    duration,
    durationFormatted: formatDuration(duration),
    thumbnailUrl: thumbnailOption.url,
    uploadDate: info.upload_date,
    viewCount: info.view_count,
    availableCategories: {
      video: videoOptions.length > 0,
      audio: audioOptions.length > 0,
      subtitles: subtitleOptions.length > 0,
      description: Boolean(descriptionText.trim().length > 0),
      thumbnail: Boolean(thumbnailOption.url),
    },
    streams: {
      video: videoOptions,
      audio: audioOptions,
      subtitles: subtitleOptions,
      description: descriptionOption,
      thumbnail: thumbnailOption,
    },
    selectedCategories: {
      video: true,
      audio: false,
      subtitles: false,
      description: false,
      thumbnail: false,
    },
    selectedVideoFormatId: videoOptions[0]?.formatId || 'best',
    selectedAudioFormatId: audioOptions[0]?.formatId || 'mp3-320',
    selectedSubtitleLanguages: subtitleOptions.length > 0 ? [subtitleOptions[0].languageCode] : [],
  };
}

function getLanguageLabel(code: string): string {
  const map: Record<string, string> = {
    ru: 'Русский',
    en: 'English',
    uk: 'Українська',
    es: 'Español',
    de: 'Deutsch',
    fr: 'Français',
    it: 'Italiano',
    ja: '日本語',
    zh: '中文',
    ko: '한국어',
  };
  return map[code.toLowerCase()] || code.toUpperCase();
}

export interface PlaylistInfo {
  title: string;
  urls: string[];
  total: number;
}

export async function scrapePlaylistUrls(
  url: string,
  customYtdlp?: string,
  browserForCookies: string = 'none',
  userDataDir?: string,
  internalCookieFile?: string | null
): Promise<PlaylistInfo> {
  const tools = detectTools(customYtdlp, undefined, userDataDir, { includeVersions: false });
  if (!tools.isYtdlpAvailable) {
    throw new Error('yt-dlp не найден в системе.');
  }

  const runPlaylistSpawn = (args: string[]): Promise<string> =>
    new Promise((resolve, reject) => {
      const child = spawn(tools.ytdlpPath, args, {
        windowsHide: true,
        env: {
          ...process.env,
          PATH: `${process.env.PATH}:/opt/homebrew/bin:/usr/local/bin:/usr/bin`,
        },
      });
      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (d) => {
        stdout += d.toString();
      });
      child.stderr.on('data', (d) => {
        stderr += d.toString();
      });

      child.on('close', (code) => {
        if (code === 0 && stdout.trim()) {
          resolve(stdout);
        } else {
          reject(new Error(stderr.trim() || `yt-dlp завершился с кодом ${code}`));
        }
      });

      child.on('error', (err) => reject(err));
    });

  // Flat playlist listing does NOT need external browser cookies or Node EJS runtime —
  // avoiding Chrome Keychain locks and flashing helper windows on macOS.
  const baseArgs = ['--flat-playlist', '--dump-single-json', '--no-warnings'];
  const attempts: string[][] = [
    [...baseArgs, url],
    [...baseArgs, '--extractor-args', 'youtube:player_client=android,web', url],
    ...(internalCookieFile ? [[...baseArgs, '--cookies', internalCookieFile, url]] : []),
  ];

  let stdout = '';
  let lastError: Error | null = null;

  for (let i = 0; i < attempts.length; i++) {
    try {
      stdout = await runPlaylistSpawn(attempts[i]);
      lastError = null;
      break;
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  if (lastError || !stdout) {
    throw lastError || new Error('Не удалось загрузить плейлист');
  }

  try {
    const data = JSON.parse(stdout);
    const entries = data.entries || [];
    const urls = entries
      .map((e: any) => e.url || (e.id ? `https://www.youtube.com/watch?v=${e.id}` : null))
      .filter(Boolean);
    return {
      title: data.title || 'Плейлист YouTube',
      urls,
      total: urls.length,
    };
  } catch (err: any) {
    throw new Error(`Ошибка парсинга плейлиста: ${err.message}`);
  }
}
