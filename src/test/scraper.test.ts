import { describe, it, expect } from 'vitest';
import { parseYtDlpOutput } from '../../electron/services/link-scraper';

describe('yt-dlp metadata parser', () => {
  const mockInfo = {
    id: 'dQw4w9WgXcQ',
    title: 'Rick Astley - Never Gonna Give You Up',
    uploader: 'Rick Astley',
    channel_url: 'https://youtube.com/@RickAstleyYT',
    duration: 213,
    description: 'Official music video for Rick Astley - Never Gonna Give You Up\n\nChapters:\n0:00 Intro\n0:45 Chorus',
    chapters: [{ title: 'Intro' }, { title: 'Chorus' }],
    thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
    thumbnails: [
      { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', width: 480, height: 360 },
      { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg', width: 1920, height: 1080 },
    ],
    formats: [
      { format_id: '137', height: 1080, width: 1920, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: 50000000 },
      { format_id: '136', height: 720, width: 1280, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: 25000000 },
      { format_id: '251', height: null, width: null, fps: null, vcodec: 'none', acodec: 'opus', abr: 160, filesize: 4000000 },
      { format_id: '140', height: null, width: null, fps: null, vcodec: 'none', acodec: 'mp4a.40.2', abr: 128, filesize: 3500000 },
    ],
    subtitles: {
      en: [{ ext: 'srt', url: 'https://example.com/en.srt' }],
      ru: [{ ext: 'vtt', url: 'https://example.com/ru.vtt' }],
    },
    automatic_captions: {
      es: [{ ext: 'srt', url: 'https://example.com/es.srt' }],
    },
  };

  it('correctly creates exactly 5 available download categories', () => {
    const pkg = parseYtDlpOutput(mockInfo, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    expect(pkg.availableCategories.video).toBe(true);
    expect(pkg.availableCategories.audio).toBe(true);
    expect(pkg.availableCategories.subtitles).toBe(true);
    expect(pkg.availableCategories.description).toBe(true);
    expect(pkg.availableCategories.thumbnail).toBe(true);
  });

  it('guarantees video options format with approximate size and resolution', () => {
    const pkg = parseYtDlpOutput(mockInfo, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    expect(pkg.streams.video.length).toBeGreaterThanOrEqual(2);
    const f1080 = pkg.streams.video.find(v => v.height === 1080);
    expect(f1080).toBeDefined();
    expect(f1080?.ext).toBe('mp4');
    expect(f1080?.resolution).toContain('1080p');
  });

  it('provides explicit codecs and bitrates for audio quality selection', () => {
    const pkg = parseYtDlpOutput(mockInfo, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    expect(pkg.streams.audio.length).toBeGreaterThanOrEqual(3);
    const mp3 = pkg.streams.audio.find(a => a.formatId === 'mp3-320');
    expect(mp3).toBeDefined();
    expect(mp3?.bitrate).toBe(320);
    expect(mp3?.codec).toBe('mp3');

    const opus = pkg.streams.audio.find(a => a.codec.toLowerCase().includes('opus'));
    expect(opus).toBeDefined();
    expect(opus?.bitrateFormatted).toContain('kbps');
  });

  it('parses subtitle tracks including author and auto-generated captions', () => {
    const pkg = parseYtDlpOutput(mockInfo, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    expect(pkg.streams.subtitles.length).toBeGreaterThanOrEqual(2);
    const ru = pkg.streams.subtitles.find(s => s.languageCode === 'ru');
    expect(ru).toBeDefined();
    expect(ru?.languageName).toBe('Русский');
  });

  it('extracts description and highest resolution thumbnail', () => {
    const pkg = parseYtDlpOutput(mockInfo, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    expect(pkg.streams.description?.charCount).toBeGreaterThan(20);
    expect(pkg.streams.description?.chaptersCount).toBe(2);
    expect(pkg.streams.thumbnail?.width).toBe(1920);
    expect(pkg.streams.thumbnail?.height).toBe(1080);
  });

  it('calculates realistic diverse approximate sizes when streams lack explicit filesize', () => {
    const infoWithMissingFilesizes = {
      id: 'test-sizes',
      title: 'Video with HLS streams',
      uploader: 'Tester',
      duration: 300, // 5 minutes
      formats: [
        // HLS comes first without filesize
        { format_id: '270', height: 1080, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: null, tbr: 4500, protocol: 'm3u8_native' },
        // HTTPS DASH stream comes later with real filesize (~130 MB for 5 min)
        { format_id: '137', height: 1080, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: 130000000, tbr: 3500, protocol: 'https' },
        // 720p only has bitrate (~75 MB for 5 min)
        { format_id: '232', height: 720, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: null, tbr: 2000, protocol: 'm3u8_native' },
        // 480p only has bitrate
        { format_id: '231', height: 480, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: null, tbr: 900, protocol: 'm3u8_native' },
        // Audio stream
        { format_id: '140', height: null, vcodec: 'none', acodec: 'mp4a.40.2', abr: 128, filesize: 4800000 },
      ],
    };

    const pkg = parseYtDlpOutput(infoWithMissingFilesizes, 'https://www.youtube.com/watch?v=test-sizes');
    const f1080 = pkg.streams.video.find(v => v.height === 1080);
    const f720 = pkg.streams.video.find(v => v.height === 720);
    const f480 = pkg.streams.video.find(v => v.height === 480);

    expect(f1080).toBeDefined();
    expect(f720).toBeDefined();
    expect(f480).toBeDefined();

    // Must have approximate tilde symbol
    expect(f1080?.filesizeFormatted).toContain('~');
    expect(f720?.filesizeFormatted).toContain('~');
    expect(f480?.filesizeFormatted).toContain('~');

    // Sizes must be strictly differentiated and proportional
    expect(f1080!.filesizeApprox!).toBeGreaterThan(f720!.filesizeApprox!);
    expect(f720!.filesizeApprox!).toBeGreaterThan(f480!.filesizeApprox!);

    // Video must not equal just the audio size
    const audioBytes = 4800000;
    expect(f1080!.filesizeApprox!).toBeGreaterThan(audioBytes * 2);
    expect(f720!.filesizeApprox!).toBeGreaterThan(audioBytes * 2);
  });
});

