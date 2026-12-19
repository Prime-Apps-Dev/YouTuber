import { describe, it, expect } from 'vitest';
import {
  buildStrategyCascade,
  isAntiBotOrFormatError,
  formatUserFriendlyYtDlpError,
  formatNetscapeCookies,
} from '../../electron/services/ytdlp-strategies';

describe('YouTube Anti-Bot Cascade & Cookie Formatting', () => {
  it('formats cookies into valid 7-column Netscape HTTP Cookie File format', () => {
    const tsv = formatNetscapeCookies([
      {
        domain: '.youtube.com',
        path: '/',
        secure: true,
        expirationDate: 1800000000.75,
        name: 'VISITOR_INFO1_LIVE',
        value: 'abc123xyz',
      },
      {
        domain: 'www.youtube.com',
        path: '/watch',
        secure: false,
        expirationDate: undefined,
        name: 'PREF',
        value: 'f6=400',
      },
    ]);

    const lines = tsv.trim().split('\n');
    expect(lines[0]).toBe('# Netscape HTTP Cookie File');
    expect(lines[1]).toBe('.youtube.com\tTRUE\t/\tTRUE\t1800000000\tVISITOR_INFO1_LIVE\tabc123xyz');
    expect(lines[2]).toBe('www.youtube.com\tFALSE\t/watch\tFALSE\t0\tPREF\tf6=400');
  });

  it('builds a 4-stage cascade starting with cookies/default and falling back to android, tv_embedded, mweb', () => {
    const strategies = buildStrategyCascade({
      browserForCookies: 'chrome',
      internalCookieFile: '/tmp/youtube-auth-cookies.txt',
      nodePath: '/opt/homebrew/bin/node',
    });

    expect(strategies.length).toBeGreaterThanOrEqual(4);
    // Stage 1: prefers internal in-app cookie file over external browser lock
    expect(strategies[0].name).toBe('in-app-cookies');
    expect(strategies[0].args).toContain('--cookies');
    expect(strategies[0].args).toContain('/tmp/youtube-auth-cookies.txt');
    expect(strategies[0].args).toContain('--js-runtimes');

    // Includes android,web and tv_embedded fallbacks without external browser cookies
    const clientArgs = strategies.map((s) => s.args.join(' '));
    expect(clientArgs.some((a) => a.includes('youtube:player_client=android,web'))).toBe(true);
    expect(clientArgs.some((a) => a.includes('youtube:player_client=tv_embedded,android,web'))).toBe(true);
    expect(clientArgs.some((a) => a.includes('youtube:player_client=mweb,android'))).toBe(true);
  });

  it('detects anti-bot, 403, keychain/cookie lock, and format errors for automatic retry', () => {
    expect(isAntiBotOrFormatError("ERROR: [youtube] jFjDetXz47Q: Sign in to confirm you're not a bot.")).toBe(true);
    expect(isAntiBotOrFormatError('HTTP Error 403: Forbidden')).toBe(true);
    expect(isAntiBotOrFormatError('ERROR: could not find chrome cookies database')).toBe(true);
    expect(isAntiBotOrFormatError('ERROR: Requested format is not available')).toBe(true);
    expect(isAntiBotOrFormatError('ERROR: [youtube] xyz: Video unavailable. This video has been removed')).toBe(false);
  });

  it('formats raw Electron IPC and yt-dlp errors into clean Russian messages', () => {
    const botErr = formatUserFriendlyYtDlpError(
      "Error invoking remote method 'scrape-url': Error: ERROR: [youtube] jFjDetXz47Q: Sign in to confirm you're not a bot. Use --cookies-from-browser"
    );
    expect(botErr).not.toContain('Error invoking remote method');
    expect(botErr).toContain('Войти в YouTube');

    const ageErr = formatUserFriendlyYtDlpError(
      "Error invoking remote method 'scrape-url': Error: ERROR: [youtube] abc: Sign in to confirm your age"
    );
    expect(ageErr).toContain('18+');

    const genericErr = formatUserFriendlyYtDlpError(
      "Error invoking remote method 'scrape-url': Error: ERROR: [youtube] abc: Private video"
    );
    expect(genericErr).not.toContain('Error invoking remote method');
    expect(genericErr).toContain('Private video');
  });
});
