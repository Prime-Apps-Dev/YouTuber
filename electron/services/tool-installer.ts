import fs from 'fs';
import path from 'path';
import https from 'https';
import zlib from 'zlib';
import { spawn, execSync, execFile } from 'child_process';
import { shell } from 'electron';

export function getLocalBinDirectory(userDataPath: string): string {
  return path.join(userDataPath, 'bin');
}

/**
 * Downloads binary with redirect and optional gzip decompression handling.
 */
function downloadFileWithRedirect(
  url: string,
  destPath: string,
  onLog?: (msg: string) => void,
  decompressGzip = false
): Promise<void> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // Follow GitHub release redirect
        return downloadFileWithRedirect(res.headers.location, destPath, onLog, decompressGzip)
          .then(resolve)
          .catch(reject);
      }

      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode}: Failed to download binary`));
      }

      const totalBytes = parseInt(res.headers['content-length'] || '0', 10);
      let downloaded = 0;
      const fileStream = fs.createWriteStream(destPath);

      res.on('data', (chunk) => {
        downloaded += chunk.length;
        if (totalBytes > 0 && onLog) {
          const percent = Math.round((downloaded / totalBytes) * 100);
          onLog(`Загрузка: ${percent}% (${(downloaded / (1024 * 1024)).toFixed(1)} MB)`);
        }
      });

      if (decompressGzip) {
        const gunzip = zlib.createGunzip();
        res.pipe(gunzip).pipe(fileStream);
        gunzip.on('error', (err) => {
          try { fs.unlinkSync(destPath); } catch {}
          reject(err);
        });
      } else {
        res.pipe(fileStream);
      }

      fileStream.on('finish', () => {
        fileStream.close();
        resolve();
      });

      fileStream.on('error', (err) => {
        try { fs.unlinkSync(destPath); } catch {}
        reject(err);
      });
    }).on('error', (err) => {
      try { fs.unlinkSync(destPath); } catch {}
      reject(err);
    });
  });
}

/**
 * Installs standalone official yt-dlp binary into userData/bin for macOS or Windows.
 */
export async function installYtDlpBinary(
  userDataPath: string,
  onLog?: (msg: string) => void
): Promise<{ success: boolean; path?: string; error?: string }> {
  try {
    const binDir = getLocalBinDirectory(userDataPath);
    if (!fs.existsSync(binDir)) {
      fs.mkdirSync(binDir, { recursive: true });
    }

    const isWin = process.platform === 'win32';
    const binaryName = isWin ? 'yt-dlp.exe' : 'yt-dlp';
    const targetBinary = path.join(binDir, binaryName);
    const tempBinary = `${targetBinary}.tmp`;

    onLog?.('Подключение к GitHub releases...');
    const downloadUrl = isWin
      ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe'
      : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos';

    await downloadFileWithRedirect(downloadUrl, tempBinary, onLog);

    if (!isWin) {
      fs.chmodSync(tempBinary, 0o755);
    }
    // Atomic rename (on Windows replace existing file safely)
    if (isWin && fs.existsSync(targetBinary)) {
      try { fs.unlinkSync(targetBinary); } catch {}
    }
    fs.renameSync(tempBinary, targetBinary);

    onLog?.('yt-dlp успешно установлен и готов к работе!');
    return { success: true, path: targetBinary };
  } catch (err: any) {
    onLog?.(`Ошибка установки yt-dlp: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Installs standalone official ffmpeg binary into userData/bin for macOS or Windows.
 * No Homebrew/Chocolatey or compilation required!
 */
export async function installFfmpegBinary(
  userDataPath: string,
  onLog?: (msg: string) => void
): Promise<{ success: boolean; path?: string; error?: string }> {
  try {
    const binDir = getLocalBinDirectory(userDataPath);
    if (!fs.existsSync(binDir)) {
      fs.mkdirSync(binDir, { recursive: true });
    }

    const isWin = process.platform === 'win32';
    const binaryName = isWin ? 'ffmpeg.exe' : 'ffmpeg';
    const targetBinary = path.join(binDir, binaryName);
    const tempBinary = `${targetBinary}.tmp`;

    const platformTag = isWin
      ? (process.arch === 'ia32' ? 'win32-ia32' : 'win32-x64')
      : (process.arch === 'arm64' ? 'darwin-arm64' : 'darwin-x64');
    const osLabel = isWin ? 'Windows' : 'macOS';

    onLog?.(`Загрузка ffmpeg для ${osLabel} (${platformTag})...`);
    const downloadUrl = `https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-${platformTag}.gz`;

    await downloadFileWithRedirect(downloadUrl, tempBinary, onLog, true);

    if (!isWin) {
      fs.chmodSync(tempBinary, 0o755);
    }
    if (isWin && fs.existsSync(targetBinary)) {
      try { fs.unlinkSync(targetBinary); } catch {}
    }
    fs.renameSync(tempBinary, targetBinary);

    onLog?.('ffmpeg успешно установлен и готов к работе!');
    return { success: true, path: targetBinary };
  } catch (err: any) {
    onLog?.(`Ошибка установки ffmpeg: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Runs brew install ffmpeg with realtime log stream if Homebrew is present.
 */
export function installFfmpegBrew(onLog?: (log: string) => void): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    let brewPath = '';
    try {
      brewPath = execSync('which brew', { encoding: 'utf-8' }).trim();
    } catch {}

    if (!brewPath && fs.existsSync('/opt/homebrew/bin/brew')) brewPath = '/opt/homebrew/bin/brew';
    if (!brewPath && fs.existsSync('/usr/local/bin/brew')) brewPath = '/usr/local/bin/brew';

    if (!brewPath) {
      const msg = 'Homebrew не обнаружен. Установите Homebrew или ffmpeg вручную.';
      onLog?.(msg);
      return resolve({ success: false, error: msg });
    }

    onLog?.('Запуск brew install ffmpeg...');
    const child = spawn(brewPath, ['install', 'ffmpeg']);

    child.stdout.on('data', (d) => onLog?.(d.toString().trim()));
    child.stderr.on('data', (d) => onLog?.(d.toString().trim()));

    child.on('close', (code) => {
      if (code === 0) {
        onLog?.('ffmpeg успешно установлен!');
        resolve({ success: true });
      } else {
        const err = `Процесс brew завершился с кодом ${code}`;
        onLog?.(err);
        resolve({ success: false, error: err });
      }
    });

    child.on('error', (err) => {
      onLog?.(`Ошибка запуска brew: ${err.message}`);
      resolve({ success: false, error: err.message });
    });
  });
}

/**
 * Opens macOS System Settings directly to Full Disk Access.
 */
export function openSystemPrivacySettings(): void {
  shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles');
}

/**
 * Triggers interactive Homebrew installation in macOS Terminal.app.
 * Homebrew requires an interactive TTY for sudo password input and confirmation.
 */
export function installHomebrewInTerminal(): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    const installCmd = '/bin/bash -c \\"$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\\"';
    const appleScript = `tell application "Terminal"
      activate
      do script "${installCmd}"
    end tell`;

    execFile('osascript', ['-e', appleScript], (err) => {
      if (err) {
        resolve({ success: false, error: err.message });
      } else {
        resolve({ success: true });
      }
    });
  });
}

/**
 * Checks GitHub Releases API for latest yt-dlp release tag.
 */
export async function checkYtDlpLatestVersion(): Promise<string | null> {
  return new Promise((resolve) => {
    const req = https.get(
      'https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest',
      {
        headers: { 'User-Agent': 'YouTuber-App' },
        timeout: 4000,
      },
      (res) => {
        if (res.statusCode !== 200) {
          return resolve(null);
        }
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve(parsed.tag_name || null);
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
  });
}
