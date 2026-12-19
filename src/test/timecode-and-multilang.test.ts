import { describe, it, expect } from 'vitest';
import { parseYtDlpOutput } from '../../electron/services/link-scraper';
import { buildPackageTasks } from '../features/grabber/buildPackageTasks';
import { GrabberPackage } from '../types/grabber';

describe('Timecode Trimming and Multi-Language Audio', () => {
  const multiLangMockInfo = {
    id: 'test-multilang',
    title: 'Multi-Language Audio Test Video',
    uploader: 'Test Creator',
    duration: 300,
    formats: [
      { format_id: '137', height: 1080, width: 1920, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: 50000000 },
      { format_id: '251-ru', height: null, width: null, fps: null, vcodec: 'none', acodec: 'opus', abr: 160, language: 'ru', format_note: 'Russian dub', filesize: 4000000 },
      { format_id: '251-en', height: null, width: null, fps: null, vcodec: 'none', acodec: 'opus', abr: 160, language: 'en', format_note: 'English original', filesize: 4000000 },
      { format_id: '140-es', height: null, width: null, fps: null, vcodec: 'none', acodec: 'mp4a.40.2', abr: 128, language: 'es', format_note: 'Spanish', filesize: 3500000 },
    ],
  };

  it('detects and preserves language and format note on native audio streams', () => {
    const pkg = parseYtDlpOutput(multiLangMockInfo, 'https://www.youtube.com/watch?v=test-multilang');
    
    const ruAudio = pkg.streams.audio.find(a => a.formatId === '251-ru');
    expect(ruAudio).toBeDefined();
    expect(ruAudio?.language).toBe('ru');
    expect(ruAudio?.formatNote).toBe('Russian dub');
    expect(ruAudio?.bitrateFormatted).toContain('[RU]');

    const enAudio = pkg.streams.audio.find(a => a.formatId === '251-en');
    expect(enAudio).toBeDefined();
    expect(enAudio?.language).toBe('en');
    expect(enAudio?.bitrateFormatted).toContain('[EN]');
  });

  it('attaches timeRange to download tasks and updates categoryLabel', () => {
    const pkg = parseYtDlpOutput(multiLangMockInfo, 'https://www.youtube.com/watch?v=test-multilang');
    const customPkg: GrabberPackage = {
      ...pkg,
      timeRange: {
        start: '00:01:30',
        end: '00:04:15',
      },
      selectedCategories: {
        video: true,
        audio: true,
        subtitles: false,
        description: false,
        thumbnail: false,
      },
    };

    const { tasks } = buildPackageTasks(customPkg);
    expect(tasks.length).toBe(2);

    const videoTask = tasks.find(t => t.category === 'video');
    expect(videoTask).toBeDefined();
    expect(videoTask?.timeRange).toEqual({ start: '00:01:30', end: '00:04:15' });
    expect(videoTask?.categoryLabel).toContain('[00:01:30 - 00:04:15]');

    const audioTask = tasks.find(t => t.category === 'audio');
    expect(audioTask).toBeDefined();
    expect(audioTask?.timeRange).toEqual({ start: '00:01:30', end: '00:04:15' });
    expect(audioTask?.categoryLabel).toContain('[00:01:30 - 00:04:15]');
  });

  it('defaults open-ended timecode ranges cleanly', () => {
    const pkg = parseYtDlpOutput(multiLangMockInfo, 'https://www.youtube.com/watch?v=test-multilang');
    const startOnlyPkg: GrabberPackage = {
      ...pkg,
      timeRange: {
        start: '00:02:00',
      },
      selectedCategories: {
        video: true,
        audio: false,
        subtitles: false,
        description: false,
        thumbnail: false,
      },
    };

    const { tasks } = buildPackageTasks(startOnlyPkg);
    expect(tasks[0].categoryLabel).toContain('[00:02:00 - конец]');
    expect(tasks[0].timeRange?.start).toBe('00:02:00');
  });
});

