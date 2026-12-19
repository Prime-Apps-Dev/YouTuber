import { BrowserWindow, session, net } from 'electron';
import fs from 'fs';
import path from 'path';
import { formatNetscapeCookies, NetscapeCookieInput } from './ytdlp-strategies';

const AUTH_PARTITION = 'persist:youtube-auth';
const AUTH_COOKIE_FILENAME = 'youtube-auth-cookies.txt';
const VISITOR_COOKIE_FILENAME = 'youtube-visitor-cookies.txt';
const LOGIN_URL =
  'https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&passive=true&continue=https%3A%2F%2Fwww.youtube.com%2F';

let activeAuthWindow: BrowserWindow | null = null;

export interface InAppAuthStatus {
  isAuthenticated: boolean;
  hasVisitorCookies: boolean;
}

export interface InAppLoginResult {
  authenticated: boolean;
  cancelled?: boolean;
  error?: string;
}

function isValidCookieFile(filePath: string): boolean {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).size > 35;
  } catch {
    return false;
  }
}

export function getAuthCookiePath(userDataDir: string): string {
  return path.join(userDataDir, AUTH_COOKIE_FILENAME);
}

export function getVisitorCookiePath(userDataDir: string): string {
  return path.join(userDataDir, VISITOR_COOKIE_FILENAME);
}

/**
 * Returns the highest-priority internal cookie file available:
 * 1. Authenticated In-App YouTube cookies (if user signed in inside the app)
 * 2. Silent zero-browser Visitor cookies (generated automatically in background)
 */
export function getEffectiveCookieFilePath(userDataDir?: string): string | null {
  if (!userDataDir) return null;
  const authPath = getAuthCookiePath(userDataDir);
  if (isValidCookieFile(authPath)) return authPath;

  const visitorPath = getVisitorCookiePath(userDataDir);
  if (isValidCookieFile(visitorPath)) return visitorPath;

  return null;
}

export function getInAppAuthStatus(userDataDir: string): InAppAuthStatus {
  return {
    isAuthenticated: isValidCookieFile(getAuthCookiePath(userDataDir)),
    hasVisitorCookies: isValidCookieFile(getVisitorCookiePath(userDataDir)),
  };
}

/**
 * Parses raw `Set-Cookie` header strings into NetscapeCookieInput entries.
 */
function parseSetCookieHeaders(rawHeaders: string[]): NetscapeCookieInput[] {
  const results: NetscapeCookieInput[] = [];
  const defaultExpiry = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;

  for (const header of rawHeaders) {
    const parts = header.split(';').map((p) => p.trim());
    const [nameValue, ...attrs] = parts;
    if (!nameValue || !nameValue.includes('=')) continue;

    const eqIdx = nameValue.indexOf('=');
    const name = nameValue.slice(0, eqIdx).trim();
    const value = nameValue.slice(eqIdx + 1).trim();
    if (!name) continue;

    let domain = '.youtube.com';
    let cookiePath = '/';
    let secure = true;
    let expirationDate = defaultExpiry;

    for (const attr of attrs) {
      const lower = attr.toLowerCase();
      if (lower.startsWith('domain=')) {
        domain = attr.slice(7).trim();
      } else if (lower.startsWith('path=')) {
        cookiePath = attr.slice(5).trim() || '/';
      } else if (lower === 'secure') {
        secure = true;
      } else if (lower.startsWith('expires=')) {
        const parsed = Date.parse(attr.slice(8).trim());
        if (!Number.isNaN(parsed)) {
          expirationDate = Math.floor(parsed / 1000);
        }
      }
    }

    results.push({ domain, path: cookiePath, secure, expirationDate, name, value });
  }

  return results;
}

/**
 * Level 2: Silently fetches fresh anonymous YouTube visitor cookies (VISITOR_INFO1_LIVE, YSC, etc.)
 * via Electron's built-in networking without touching Chrome, Safari, or macOS Keychain.
 */
export async function refreshVisitorCookies(userDataDir: string): Promise<boolean> {
  try {
    const response = await net.fetch('https://www.youtube.com/', {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    const rawSetCookies =
      typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : (response.headers.get('set-cookie') || '').split(/,(?=\s*[a-zA-Z0-9_-]+=)/);

    const parsed = parseSetCookieHeaders(rawSetCookies);
    if (parsed.length === 0) return false;

    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(getVisitorCookiePath(userDataDir), formatNetscapeCookies(parsed), 'utf-8');
    return true;
  } catch {
    return false;
  }
}

/**
 * Level 4: Opens a clean isolated In-App Electron window for signing in to YouTube
 * (for 18+ age-restricted or members-only videos). Automatically exports cookies and closes.
 */
export async function openInAppYouTubeLogin(
  parentWindow: BrowserWindow | null,
  userDataDir: string
): Promise<InAppLoginResult> {
  if (activeAuthWindow && !activeAuthWindow.isDestroyed()) {
    activeAuthWindow.focus();
    return { authenticated: false, cancelled: true };
  }

  const authSession = session.fromPartition(AUTH_PARTITION);

  return new Promise<InAppLoginResult>((resolve) => {
    let settled = false;
    const finish = (result: InAppLoginResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const win = new BrowserWindow({
      width: 520,
      height: 700,
      parent: parentWindow || undefined,
      modal: false,
      title: 'Вход в YouTube — YouTuber',
      autoHideMenuBar: true,
      webPreferences: {
        session: authSession,
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    activeAuthWindow = win;

    const tryExportAuthCookies = async () => {
      if (settled || win.isDestroyed()) return;
      try {
        const allCookies = await authSession.cookies.get({});
        const relevant = allCookies.filter(
          (c) => c.domain && (c.domain.includes('youtube.com') || c.domain.includes('google.com'))
        );

        const hasSessionToken = relevant.some(
          (c) =>
            c.domain?.includes('youtube.com') &&
            (c.name === 'SAPISID' || c.name === '__Secure-3PSID' || c.name === 'LOGIN_INFO')
        );

        if (hasSessionToken) {
          fs.mkdirSync(userDataDir, { recursive: true });
          const content = formatNetscapeCookies(relevant);
          fs.writeFileSync(getAuthCookiePath(userDataDir), content, 'utf-8');
          finish({ authenticated: true });
          if (!win.isDestroyed()) win.close();
        }
      } catch (err: any) {
        finish({ authenticated: false, error: err?.message || 'Ошибка сохранения куки' });
      }
    };

    win.webContents.on('did-navigate', (_e, navUrl) => {
      if (navUrl.startsWith('https://www.youtube.com') || navUrl.startsWith('https://m.youtube.com')) {
        void tryExportAuthCookies();
      }
    });

    win.webContents.on('did-finish-load', () => {
      const currentUrl = win.webContents.getURL();
      if (currentUrl.startsWith('https://www.youtube.com') || currentUrl.startsWith('https://m.youtube.com')) {
        void tryExportAuthCookies();
      }
    });

    win.on('closed', () => {
      activeAuthWindow = null;
      finish({ authenticated: false, cancelled: true });
    });

    void win.loadURL(LOGIN_URL);
  });
}

/**
 * Signs out of the built-in YouTube session and deletes stored auth cookies.
 */
export async function clearInAppAuth(userDataDir: string): Promise<boolean> {
  try {
    const authPath = getAuthCookiePath(userDataDir);
    if (fs.existsSync(authPath)) {
      fs.unlinkSync(authPath);
    }
    const authSession = session.fromPartition(AUTH_PARTITION);
    await authSession.clearStorageData();
    return true;
  } catch {
    return false;
  }
}
