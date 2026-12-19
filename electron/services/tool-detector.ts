import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

export interface DetectedTools {
  ytdlpPath: string;
  ffmpegPath: string;
  nodePath: string;
  brewPath?: string;
  isYtdlpAvailable: boolean;
  isFfmpegAvailable: boolean;
  isNodeAvailable: boolean;
  isBrewAvailable?: boolean;
  ytdlpVersion?: string;
  ffmpegVersion?: string;
  nodeVersion?: string;
}

export interface DetectToolsOptions {
  /** Skip expensive synchronous `--version` subprocess calls (default: true for cached hits, false on full refresh). */
  includeVersions?: boolean;
  /** Force re-scanning filesystem and PATH even when a cached result exists. */
  forceRefresh?: boolean;
}

const toolsCache = new Map<string, DetectedTools>();

function buildCacheKey(customYtdlp?: string, customFfmpeg?: string, userDataDir?: string): string {
  return `${customYtdlp || ''}|${customFfmpeg || ''}|${userDataDir || ''}`;
}

/**
 * Clears cached tool detection results (call after settings change or binary install).
 */
export function invalidateToolsCache(): void {
  toolsCache.clear();
}

function isCacheEntryValid(cached: DetectedTools): boolean {
  if (cached.isYtdlpAvailable && (!cached.ytdlpPath || !fs.existsSync(cached.ytdlpPath))) {
    return false;
  }
  if (cached.isFfmpegAvailable && (!cached.ffmpegPath || !fs.existsSync(cached.ffmpegPath))) {
    return false;
  }
  if (cached.isNodeAvailable && (!cached.nodePath || !fs.existsSync(cached.nodePath))) {
    return false;
  }
  return true;
}

/**
 * Robust detection of yt-dlp, ffmpeg and node executables across macOS / Linux / Windows.
 * Results are cached in memory to prevent blocking the Electron main thread on every scrape/download.
 */
export function detectTools(
  customYtdlp?: string,
  customFfmpeg?: string,
  userDataDir?: string,
  options: DetectToolsOptions = {}
): DetectedTools {
  const { includeVersions = true, forceRefresh = false } = options;
  const cacheKey = buildCacheKey(customYtdlp, customFfmpeg, userDataDir);
  const cached = toolsCache.get(cacheKey);

  if (!forceRefresh && cached && isCacheEntryValid(cached)) {
    const hasVersions = !includeVersions || Boolean(cached.ytdlpVersion || !cached.isYtdlpAvailable);
    if (hasVersions) {
      return cached;
    }
  }

  let ytdlpPath = customYtdlp || '';
  let ffmpegPath = customFfmpeg || '';
  let nodePath = '';

  const isWin = process.platform === 'win32';
  const lookupCmd = (name: string) => (isWin ? `where ${name}` : `which ${name}`);
  const firstFoundPath = (cmdOut: string) => cmdOut.split(/\r?\n/)[0]?.trim() || '';

  // 1. Detect Node for YouTube JS challenge solving
  try {
    const nodeOut = firstFoundPath(execSync(lookupCmd('node'), { encoding: 'utf-8' }));
    if (nodeOut && fs.existsSync(nodeOut)) {
      nodePath = nodeOut;
    }
  } catch {
    if (!isWin) {
      if (fs.existsSync('/usr/local/bin/node')) nodePath = '/usr/local/bin/node';
      else if (fs.existsSync('/opt/homebrew/bin/node')) nodePath = '/opt/homebrew/bin/node';
    }
  }

  // 2. Detect yt-dlp
  if (!ytdlpPath || !fs.existsSync(ytdlpPath)) {
    const ytdlpName = isWin ? 'yt-dlp.exe' : 'yt-dlp';
    const candidatePaths = [
      ...(userDataDir ? [path.join(userDataDir, 'bin', ytdlpName)] : []),
      ...(isWin
        ? []
        : [
            '/Library/Frameworks/Python.framework/Versions/3.11/bin/yt-dlp',
            '/opt/homebrew/bin/yt-dlp',
            '/usr/local/bin/yt-dlp',
            '/usr/bin/yt-dlp',
          ]),
    ];

    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        ytdlpPath = p;
        break;
      }
    }

    if (!ytdlpPath) {
      try {
        const whichYt = firstFoundPath(execSync(lookupCmd('yt-dlp'), { encoding: 'utf-8' }));
        if (whichYt && fs.existsSync(whichYt)) ytdlpPath = whichYt;
      } catch {}
    }
  }

  // 3. Detect ffmpeg
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
    const ffmpegName = isWin ? 'ffmpeg.exe' : 'ffmpeg';
    const candidateFfmpeg = [
      ...(userDataDir ? [path.join(userDataDir, 'bin', ffmpegName)] : []),
      ...(isWin
        ? []
        : ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg']),
    ];

    for (const p of candidateFfmpeg) {
      if (fs.existsSync(p)) {
        ffmpegPath = p;
        break;
      }
    }

    if (!ffmpegPath) {
      try {
        const whichFf = firstFoundPath(execSync(lookupCmd('ffmpeg'), { encoding: 'utf-8' }));
        if (whichFf && fs.existsSync(whichFf)) ffmpegPath = whichFf;
      } catch {}
    }
  }

  // 4. Detect Homebrew (macOS package manager)
  let brewPath = '';
  if (!isWin) {
    try {
      const whichBrew = firstFoundPath(execSync('which brew', { encoding: 'utf-8' }));
      if (whichBrew && fs.existsSync(whichBrew)) brewPath = whichBrew;
    } catch {}
    if (!brewPath && fs.existsSync('/opt/homebrew/bin/brew')) brewPath = '/opt/homebrew/bin/brew';
    if (!brewPath && fs.existsSync('/usr/local/bin/brew')) brewPath = '/usr/local/bin/brew';
  }

  // 5. Detect tool versions (expensive synchronous subprocesses — only when explicitly requested)
  let ytdlpVersion: string | undefined = cached?.ytdlpVersion;
  if (includeVersions && ytdlpPath && fs.existsSync(ytdlpPath)) {
    try {
      ytdlpVersion = execSync(`"${ytdlpPath}" --version`, { encoding: 'utf-8', timeout: 3000 }).trim();
    } catch {}
  }

  let ffmpegVersion: string | undefined = cached?.ffmpegVersion;
  if (includeVersions && ffmpegPath && fs.existsSync(ffmpegPath)) {
    try {
      const ffOut = execSync(`"${ffmpegPath}" -version`, { encoding: 'utf-8', timeout: 3000 });
      const firstLine = ffOut.split('\n')[0] || '';
      const match = firstLine.match(/version\s+([^\s]+)/i);
      ffmpegVersion = match ? match[1] : firstLine.trim();
    } catch {}
  }

  let nodeVersion: string | undefined = cached?.nodeVersion;
  if (includeVersions && nodePath && fs.existsSync(nodePath)) {
    try {
      nodeVersion = execSync(`"${nodePath}" -v`, { encoding: 'utf-8', timeout: 3000 }).trim();
    } catch {}
  }

  const result: DetectedTools = {
    ytdlpPath,
    ffmpegPath,
    nodePath,
    brewPath,
    isYtdlpAvailable: Boolean(ytdlpPath && fs.existsSync(ytdlpPath)),
    isFfmpegAvailable: Boolean(ffmpegPath && fs.existsSync(ffmpegPath)),
    isNodeAvailable: Boolean(nodePath && fs.existsSync(nodePath)),
    isBrewAvailable: Boolean(brewPath && fs.existsSync(brewPath)),
    ytdlpVersion,
    ffmpegVersion,
    nodeVersion,
  };

  toolsCache.set(cacheKey, result);
  return result;
}
