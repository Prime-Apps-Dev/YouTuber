import { describe, it, expect } from 'vitest';
import {
  buildOutputBaseTemplate,
  parseTimecodeToSeconds,
  validateTimeRange,
} from '../../electron/services/ytdlp-strategies';
import { applyDefaultSelectionToPackage, DEFAULT_CATEGORY_SELECTION } from '../store/grabberUtils';
import { buildPackageTasks } from '../features/grabber/buildPackageTasks';
import { GrabberPackage } from '../types/grabber';

const makePkgWithMp3AndNative = (): GrabberPackage => ({
  id: 'v5-id',
  url: 'https://www.youtube.com/watch?v=v5-id',
  title: 'Audio Test',
  channel: 'Channel',
  duration: 240,
  durationFormatted: '4:00',
  thumbnailUrl: 'https://example.com/t.jpg',
  availableCategories: { video: true, audio: true, subtitles: false, description: false, thumbnail: false },
  streams: {
    video: [{ formatId: '137', resolution: '1080p', height: 1080, ext: 'mp4', filesizeFormatted: '50 MB' }],
    audio: [
      { formatId: 'mp3-320', codec: 'mp3', bitrate: 320, bitrateFormatted: '320 kbps', ext: 'mp3', filesizeFormatted: '9 MB' },
      { formatId: 'mp3-256', codec: 'mp3', bitrate: 256, bitrateFormatted: '256 kbps', ext: 'mp3', filesizeFormatted: '7 MB' },
      { formatId: '251', codec: 'opus', bitrate: 160, bitrateFormatted: '160 kbps', ext: 'opus', filesizeFormatted: '4 MB' },
      { formatId: '140', codec: 'aac', bitrate: 128, bitrateFormatted: '128 kbps', ext: 'm4a', filesizeFormatted: '3 MB' },
    ],
    subtitles: [],
  },
  selectedCategories: { video: false, audio: true, subtitles: false, description: false, thumbnail: false },
  selectedVideoFormatId: '137',
  selectedAudioFormatId: '251',
  selectedSubtitleLanguages: [],
});

describe('Engine Polish v5: Clean Filenames, Timecode Validation & Native Audio Preservation', () => {
  it('builds clean filenames without [id] when cleanFilenames is enabled and appends safe timeRange suffix', () => {
    const standard = buildOutputBaseTemplate('/out', undefined, false);
    expect(standard).toBe('/out/%(title)s [%(id)s]');

    const clean = buildOutputBaseTemplate('/out', undefined, true);
    expect(clean).toBe('/out/%(title)s');

    const trimmed = buildOutputBaseTemplate('/out', { start: '00:01:30', end: '00:03:00' }, true);
    expect(trimmed).toBe('/out/%(title)s [00-01-30_00-03-00]');
  });

  it('parses and validates timecode ranges accurately', () => {
    expect(parseTimecodeToSeconds('01:30')).toBe(90);
    expect(parseTimecodeToSeconds('01:02:03')).toBe(3723);
    expect(parseTimecodeToSeconds('45')).toBe(45);
    expect(parseTimecodeToSeconds('1.30')).toBeNull();
    expect(parseTimecodeToSeconds('99:99')).toBeNull();

    expect(validateTimeRange('00:10', '01:00')).toBeNull();
    expect(validateTimeRange('02:00', '01:00')).toContain('меньше');
    expect(validateTimeRange('bad', '01:00')).toContain('формат');
  });

  it('preserves native Opus/M4A selection in buildPackageTasks without forcing MP3 transcoding', () => {
    const pkg = makePkgWithMp3AndNative();
    const { tasks } = buildPackageTasks(pkg);
    expect(tasks).toHaveLength(1);
    expect(tasks[0].formatDetail).toBe('251|opus-best');
  });

  it('selects matching mp3-256 option in applyDefaultSelectionToPackage when defaultAudioFormat is mp3-256', () => {
    const pkg = makePkgWithMp3AndNative();
    const applied = applyDefaultSelectionToPackage(pkg, DEFAULT_CATEGORY_SELECTION, {
      defaultAudioFormat: 'mp3-256',
    });
    expect(applied.selectedAudioFormatId).toBe('mp3-256');
  });
});
