import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { detectTools, invalidateToolsCache } from '../../electron/services/tool-detector';
import { getDebouncedStorage, extractSupportedUrls } from '../store/grabberUtils';

describe('Performance & Instant Clipboard Grabber', () => {
  beforeEach(() => {
    invalidateToolsCache();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('detectTools caches results for identical arguments and refreshes when invalidated', () => {
    const first = detectTools('/non/existent/yt-dlp', '/non/existent/ffmpeg', '/tmp/yt-cache-test', {
      includeVersions: false,
    });
    const second = detectTools('/non/existent/yt-dlp', '/non/existent/ffmpeg', '/tmp/yt-cache-test', {
      includeVersions: false,
    });

    expect(second).toBe(first);

    invalidateToolsCache();
    const third = detectTools('/non/existent/yt-dlp', '/non/existent/ffmpeg', '/tmp/yt-cache-test', {
      includeVersions: false,
    });
    expect(third).not.toBe(first);
    expect(third.isYtdlpAvailable).toBe(first.isYtdlpAvailable);
  });

  it('getDebouncedStorage returns latest pending value immediately and coalesces writes', () => {
    vi.useFakeTimers();
    const storage = getDebouncedStorage(200);

    storage.setItem('k', 'v1');
    storage.setItem('k', 'v2');
    storage.setItem('k', 'v3');

    // Synchronous read always reflects the newest pending write
    expect(storage.getItem('k')).toBe('v3');

    vi.advanceTimersByTime(250);
    expect(storage.getItem('k')).toBe('v3');

    storage.removeItem('k');
    expect(storage.getItem('k')).toBeNull();
  });

  it('extractSupportedUrls extracts consecutive clipboard URLs across platforms', () => {
    const raw = [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtu.be/abc123def45',
      'https://www.instagram.com/reel/Cxyz123/',
      'https://www.tiktok.com/@user/video/1234567890',
    ].join('\n');

    const urls = extractSupportedUrls(raw);
    expect(urls).toHaveLength(4);
    expect(urls[0]).toContain('youtube.com/watch?v=dQw4w9WgXcQ');
    expect(urls[1]).toContain('youtu.be/abc123def45');
    expect(urls[2]).toContain('instagram.com/reel/Cxyz123/');
    expect(urls[3]).toContain('tiktok.com/@user/video/1234567890');
  });
});
