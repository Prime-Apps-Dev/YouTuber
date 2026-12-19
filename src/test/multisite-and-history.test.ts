import { describe, it, expect, beforeEach } from 'vitest';
import { isSupportedVideoUrl, extractSupportedUrls } from '../store/grabberUtils';
import { buildStrategyCascade } from '../../electron/services/ytdlp-strategies';
import { useDownloadStore } from '../store/useDownloadStore';
import { DownloadTask } from '../types/download';

describe('Multi-site URL Support & Download History Badge', () => {
  beforeEach(() => {
    useDownloadStore.setState({ tasks: [], downloadedHistory: {} });
  });

  it('recognizes YouTube, Instagram, TikTok, X/Twitter, Vimeo, Twitch, VK, Rutube, SoundCloud URLs', () => {
    expect(isSupportedVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(true);
    expect(isSupportedVideoUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(true);
    expect(isSupportedVideoUrl('https://www.instagram.com/reel/Cx123456/')).toBe(true);
    expect(isSupportedVideoUrl('https://www.tiktok.com/@user/video/7123456789')).toBe(true);
    expect(isSupportedVideoUrl('https://x.com/user/status/123456789')).toBe(true);
    expect(isSupportedVideoUrl('https://vimeo.com/123456789')).toBe(true);
    expect(isSupportedVideoUrl('https://www.twitch.tv/videos/123456789')).toBe(true);
    expect(isSupportedVideoUrl('https://vkvideo.ru/video-123_456')).toBe(true);
    expect(isSupportedVideoUrl('https://rutube.ru/video/abcdef123456/')).toBe(true);
    expect(isSupportedVideoUrl('https://soundcloud.com/artist/track')).toBe(true);

    // Non-media links should not trigger auto-clipboard capture
    expect(isSupportedVideoUrl('https://docs.google.com/document/d/123')).toBe(false);
    expect(isSupportedVideoUrl('just some random text')).toBe(false);
  });

  it('extracts multiple supported platform URLs from mixed multiline text', () => {
    const text = `
      Посмотри эти ролики:
      https://www.instagram.com/reel/ABC123/
      https://www.tiktok.com/@creator/video/987654321
      https://youtu.be/jFjDetXz47Q
      https://example.com/not-a-video
    `;
    const urls = extractSupportedUrls(text);
    expect(urls).toEqual([
      'https://www.instagram.com/reel/ABC123/',
      'https://www.tiktok.com/@creator/video/987654321',
      'https://youtu.be/jFjDetXz47Q',
    ]);
  });

  it('uses clean non-YouTube strategies without youtube:player_client for Instagram/TikTok URLs', () => {
    const strategies = buildStrategyCascade({
      browserForCookies: 'none',
      internalCookieFile: null,
      isYouTube: false,
    });
    expect(strategies.length).toBeGreaterThanOrEqual(1);
    expect(strategies.some((s) => s.args.join(' ').includes('youtube:player_client'))).toBe(false);
  });

  it('records completed tasks in downloadedHistory and detects duplicates by id or url', () => {
    const completedTask: DownloadTask = {
      id: 'task-1',
      packageId: 'vid-dup-1',
      url: 'https://www.youtube.com/watch?v=vid-dup-1',
      title: 'Duplicate Test',
      channel: 'Channel',
      thumbnailUrl: '',
      category: 'video',
      categoryLabel: 'Видео 1080p',
      formatDetail: '137',
      destinationPath: '/tmp/test.mp4',
      destinationFilename: 'test.mp4',
      status: 'completed',
      progressPercent: 100,
      downloadSpeed: 'Готово',
      eta: '00:00',
      downloadedBytes: 100,
      totalBytes: 100,
      downloadedFormatted: '100 B',
      totalFormatted: '100 B',
      createdAt: Date.now(),
    };

    useDownloadStore.getState().recordCompletedTasks([completedTask]);
    const store = useDownloadStore.getState();
    expect(store.isPreviouslyDownloaded('vid-dup-1', 'https://other.url')).toBe(true);
    expect(store.isPreviouslyDownloaded('other-id', 'https://www.youtube.com/watch?v=vid-dup-1')).toBe(true);
    expect(store.isPreviouslyDownloaded('fresh-id', 'https://www.youtube.com/watch?v=fresh')).toBe(false);
  });
});
