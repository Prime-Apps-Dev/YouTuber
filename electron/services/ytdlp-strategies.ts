/**
 * Pure YouTube anti-bot cascade strategies, Netscape cookie formatter,
 * and human-friendly error translator for yt-dlp.
 */

export interface NetscapeCookieInput {
  domain?: string;
  path?: string;
  secure?: boolean;
  expirationDate?: number;
  name: string;
  value: string;
}

export interface StrategyOptions {
  browserForCookies?: string;
  internalCookieFile?: string | null;
  nodePath?: string;
  isYouTube?: boolean;
}

export function isYouTubeUrl(url: string): boolean {
  return /(?:youtube\.com|youtu\.be)/i.test(url);
}

export interface YtDlpStrategy {
  name: string;
  label: string;
  args: string[];
}

/**
 * Formats cookies into standard 7-column Netscape HTTP Cookie File format
 * understood natively by `yt-dlp --cookies <file>`.
 */
export function formatNetscapeCookies(cookies: NetscapeCookieInput[]): string {
  const lines = ['# Netscape HTTP Cookie File'];
  for (const c of cookies) {
    if (!c.name || !c.domain) continue;
    const domain = c.domain;
    const includeSubdomains = domain.startsWith('.') ? 'TRUE' : 'FALSE';
    const cookiePath = c.path || '/';
    const secure = c.secure ? 'TRUE' : 'FALSE';
    const expiry =
      typeof c.expirationDate === 'number' && Number.isFinite(c.expirationDate)
        ? Math.floor(c.expirationDate)
        : 0;
    const safeValue = (c.value || '').replace(/[\r\n\t]/g, '');
    lines.push(`${domain}\t${includeSubdomains}\t${cookiePath}\t${secure}\t${expiry}\t${c.name}\t${safeValue}`);
  }
  return lines.join('\n') + '\n';
}

/**
 * Builds an ordered cascade of yt-dlp argument presets that progressively
 * bypass YouTube anti-bot challenges without requiring external browsers:
 *  1. In-app Electron cookie file (auth or visitor) + PO-Token JS runtime (if available)
 *  2. External browser cookies (if explicitly selected by user)
 *  3. Android + Web player client (no external browser lock)
 *  4. Smart TV Embedded + Android + Web client (cookie-free)
 *  5. Mobile Web + Android client (cookie-free)
 */
export function buildStrategyCascade(options: StrategyOptions): YtDlpStrategy[] {
  const { browserForCookies, internalCookieFile, nodePath, isYouTube = true } = options;

  // Non-YouTube platforms (Instagram, TikTok, Vimeo, VK, Rutube, X, etc.):
  // clean direct extraction + optional browser cookies fallback without YouTube player_client flags
  if (!isYouTube) {
    const strategies: YtDlpStrategy[] = [
      { name: 'direct', label: 'Прямой запрос', args: [] },
    ];
    if (browserForCookies && browserForCookies !== 'none') {
      strategies.push({
        name: `browser-${browserForCookies}`,
        label: `Куки ${browserForCookies}`,
        args: ['--cookies-from-browser', browserForCookies],
      });
    }
    return strategies;
  }

  const jsRuntimeArgs = nodePath
    ? ['--js-runtimes', `node:${nodePath}`, '--remote-components', 'ejs:github']
    : [];

  const strategies: YtDlpStrategy[] = [];

  if (internalCookieFile) {
    strategies.push({
      name: 'in-app-cookies',
      label: 'Встроенная сессия',
      args: [...jsRuntimeArgs, '--cookies', internalCookieFile],
    });
  }

  if (browserForCookies && browserForCookies !== 'none') {
    strategies.push({
      name: `browser-${browserForCookies}`,
      label: `Куки ${browserForCookies}`,
      args: [...jsRuntimeArgs, '--cookies-from-browser', browserForCookies],
    });
  }

  // Level 1: Android + Web client (avoids web-only botguard while keeping DASH formats)
  strategies.push({
    name: 'android-web',
    label: 'Авто-обход (Android)',
    args: [
      ...jsRuntimeArgs,
      '--extractor-args',
      'youtube:player_client=android,web',
      ...(internalCookieFile ? ['--cookies', internalCookieFile] : []),
    ],
  });

  // Level 2: TV Embedded + Android + Web (cookie-free Smart TV endpoint)
  strategies.push({
    name: 'tv-embedded',
    label: 'Авто-обход (TV)',
    args: [...jsRuntimeArgs, '--extractor-args', 'youtube:player_client=tv_embedded,android,web'],
  });

  // Level 3: Mobile Web + Android (cookie-free fallback)
  strategies.push({
    name: 'mweb-android',
    label: 'Авто-обход (Mobile)',
    args: [...jsRuntimeArgs, '--extractor-args', 'youtube:player_client=mweb,android'],
  });

  return strategies;
}

/**
 * Checks whether a yt-dlp stderr output represents an anti-bot challenge,
 * cookie database lock, HTTP 403, or client-specific format restriction
 * that can be recovered by trying the next strategy in the cascade.
 */
export function isAntiBotOrFormatError(stderr: string): boolean {
  const lower = stderr.toLowerCase();
  return (
    lower.includes("sign in to confirm you're not a bot") ||
    lower.includes('confirm you\u2019re not a bot') ||
    lower.includes('not a bot') ||
    lower.includes('403') ||
    lower.includes('forbidden') ||
    lower.includes('could not find') ||
    lower.includes('cookies') ||
    lower.includes('dpapi') ||
    lower.includes('keychain') ||
    lower.includes('requested format is not available') ||
    lower.includes('po token') ||
    lower.includes('sabr')
  );
}

/**
 * Strips raw Electron IPC prefixes and translates common YouTube / yt-dlp errors
 * into clear, actionable Russian messages.
 */
export function formatUserFriendlyYtDlpError(rawError: string): string {
  const cleaned = rawError
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^ERROR:\s*/i, '')
    .replace(/^\[youtube[^\]]*\]\s*[a-zA-Z0-9_-]{6,}:\s*/i, '')
    .trim();

  const lower = cleaned.toLowerCase();

  if (lower.includes('not a bot') || lower.includes('confirm you')) {
    if (lower.includes('age')) {
      return 'Видео имеет ограничение 18+. Нажмите «Войти в YouTube» в Настройках для встроенной авторизации.';
    }
    return 'YouTube временно ограничил анонимные запросы. Нажмите «Войти в YouTube» в Настройках — это полностью снимет проверку на бота.';
  }

  if (lower.includes('sign in to confirm your age') || lower.includes('age-restricted')) {
    return 'Видео имеет возрастное ограничение 18+. Нажмите «Войти в YouTube» в Настройках для встроенной авторизации.';
  }

  if (lower.includes('members-only') || lower.includes('join this channel')) {
    return 'Видео доступно только спонсорам канала. Нажмите «Войти в YouTube» в Настройках.';
  }

  if (lower.includes('timed out') || lower.includes('unable to download webpage') || lower.includes('enotfound')) {
    return 'Сбой сети при обращении к YouTube. Проверьте интернет-соединение и повторите попытку.';
  }

  return cleaned || 'Не удалось получить данные видео';
}

/**
 * Builds yt-dlp arguments for VIDEO downloads, preferring Apple/QuickTime-compatible
 * AAC (m4a) audio over Opus when merging into MP4 so macOS & iPhone play sound natively.
 */
export function buildVideoDownloadArgs(
  formatDetail: string | undefined,
  appleCompatibleMp4 = true
): string[] {
  const formatId = formatDetail || 'best';
  const args: string[] = [];

  if (appleCompatibleMp4) {
    if (formatId === 'best') {
      args.push('-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio[ext=m4a]/bestvideo+bestaudio/best');
    } else {
      args.push('-f', `${formatId}+bestaudio[ext=m4a]/${formatId}+bestaudio/best`);
    }
  } else {
    if (formatId === 'best') {
      args.push('-f', 'bestvideo+bestaudio/best');
    } else {
      args.push('-f', `${formatId}+bestaudio/best`);
    }
  }

  args.push('--merge-output-format', 'mp4');
  return args;
}

/**
 * Builds yt-dlp arguments for AUDIO downloads.
 * Supports structured `formatId|targetFormat` (e.g. `251|opus-best`, `140|m4a-best`, `251|mp3-320`)
 * as well as legacy `mp3-320` strings — honoring the exact stream selected by the user.
 */
export function buildAudioDownloadArgs(
  formatDetail: string | undefined,
  fallbackAudioFormat = 'mp3-320'
): string[] {
  const raw = (formatDetail || fallbackAudioFormat).trim();
  let formatId = '';
  let targetSpec = fallbackAudioFormat;

  if (raw.includes('|')) {
    const [idPart, specPart] = raw.split('|');
    formatId = idPart.trim();
    targetSpec = (specPart || fallbackAudioFormat).trim();
  } else if (/^\d+$/.test(raw) || /^[a-zA-Z0-9_-]+-[a-zA-Z0-9_-]+$/.test(raw) && !raw.startsWith('mp3') && !raw.startsWith('m4a') && !raw.startsWith('opus')) {
    formatId = raw;
  } else {
    targetSpec = raw;
  }

  const args: string[] = [];
  if (formatId && formatId !== 'best') {
    args.push('-f', `${formatId}/bestaudio`);
  }

  args.push('--embed-metadata');
  const lower = targetSpec.toLowerCase();

  if (lower.startsWith('mp3')) {
    const quality = lower.split('-')[1] || '320';
    args.push('-x', '--audio-format', 'mp3', '--audio-quality', `${quality}k`, '--embed-thumbnail');
  } else if (lower.includes('m4a') || lower.includes('aac')) {
    args.push('-x', '--audio-format', 'm4a', '--embed-thumbnail');
  } else if (lower.includes('opus')) {
    args.push('-x', '--audio-format', 'opus');
  } else {
    args.push('-x', '--audio-format', 'mp3', '--audio-quality', '320k', '--embed-thumbnail');
  }

  return args;
}

/**
 * Parses yt-dlp speed string (e.g. "5.50MiB/s", "512KiB/s", "1.2MB/s") into bytes/sec.
 */
export function parseSpeedToBytesPerSec(speedStr?: string): number {
  if (!speedStr) return 0;
  const match = speedStr.trim().match(/^([\d.]+)\s*(Ki?B|Mi?B|Gi?B|B)\/s$/i);
  if (!match) return 0;
  const val = parseFloat(match[1]);
  if (Number.isNaN(val) || val <= 0) return 0;
  const unit = match[2].toLowerCase();
  if (unit.startsWith('g')) return val * 1024 * 1024 * 1024;
  if (unit.startsWith('m')) return val * 1024 * 1024;
  if (unit.startsWith('k')) return val * 1024;
  return val;
}

/**
 * Formats aggregated bytes/sec into readable Russian speed string.
 */
export function formatTotalSpeed(bytesPerSec: number): string {
  if (!bytesPerSec || bytesPerSec <= 0) return '';
  if (bytesPerSec >= 1024 * 1024) {
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} МБ/с`;
  }
  if (bytesPerSec >= 1024) {
    return `${Math.round(bytesPerSec / 1024)} КБ/с`;
  }
  return `${Math.round(bytesPerSec)} Б/с`;
}

/**
 * Builds the yt-dlp output template path, supporting clean filenames (without [id])
 * and collision-free timecode suffixes when trimming multiple clips from the same video.
 */
export function buildOutputBaseTemplate(
  outDir: string,
  timeRange?: { start?: string; end?: string },
  cleanFilenames = false
): string {
  const baseName = cleanFilenames ? '%(title)s' : '%(title)s [%(id)s]';
  let rangeSuffix = '';
  if (timeRange && (timeRange.start?.trim() || timeRange.end?.trim())) {
    const safeStart = (timeRange.start?.trim() || '00-00').replace(/:/g, '-');
    const safeEnd = (timeRange.end?.trim() || 'end').replace(/:/g, '-');
    rangeSuffix = ` [${safeStart}_${safeEnd}]`;
  }
  const normalizedDir = outDir.replace(/[\\/]+$/, '');
  return `${normalizedDir}/${baseName}${rangeSuffix}`;
}

/**
 * Parses a timecode string (ss, mm:ss, or hh:mm:ss) into total seconds, or null if invalid.
 */
export function parseTimecodeToSeconds(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d{1,2}(:\d{1,2}){0,2}$/.test(trimmed)) return null;
  const parts = trimmed.split(':').map((p) => parseInt(p, 10));
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) {
    const [m, s] = parts;
    if (s >= 60) return null;
    return m * 60 + s;
  }
  const [h, m, s] = parts;
  if (m >= 60 || s >= 60) return null;
  return h * 3600 + m * 60 + s;
}

/**
 * Validates start/end timecode strings and returns a Russian error message or null if valid.
 */
export function validateTimeRange(start: string, end: string): string | null {
  const s = start.trim();
  const e = end.trim();
  if (!s && !e) return null;

  const sSec = s ? parseTimecodeToSeconds(s) : null;
  const eSec = e ? parseTimecodeToSeconds(e) : null;

  if (s && sSec === null) {
    return 'Неверный формат времени начала (используйте мм:сс или чч:мм:сс)';
  }
  if (e && eSec === null) {
    return 'Неверный формат времени конца (используйте мм:сс или чч:мм:сс)';
  }
  if (sSec !== null && eSec !== null && sSec >= eSec) {
    return 'Время начала должно быть меньше времени окончания';
  }
  return null;
}
