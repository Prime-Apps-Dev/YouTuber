import { describe, it, expect } from 'vitest';
import {
  buildAudioDownloadArgs,
  buildVideoDownloadArgs,
  parseSpeedToBytesPerSec,
  formatTotalSpeed,
} from '../../electron/services/ytdlp-strategies';
import { applyDefaultSelectionToPackage, DEFAULT_CATEGORY_SELECTION } from '../store/grabberUtils';
import { buildPackageTasks } from '../features/grabber/buildPackageTasks';
import { GrabberPackage } from '../types/grabber';

const makePkg = (): GrabberPackage => ({
  id: 'vid-1',
  url: 'https://www.youtube.com/watch?v=vid-1',
  title: 'Test Video',
  channel: 'Channel',
  duration: 200,
  durationFormatted: '3:20',
  thumbnailUrl: 'https://example.com/t.jpg',
  availableCategories: { video: true, audio: true, subtitles: false, description: false, thumbnail: false },
  streams: {
    video: [
      { formatId: 'v2160', resolution: '2160p', height: 2160, ext: 'mp4', filesizeFormatted: '100 MB' },
      { formatId: 'v1080', resolution: '1080p', height: 1080, ext: 'mp4', filesizeFormatted: '50 MB' },
      { formatId: 'v720', resolution: '720p', height: 720, ext: 'mp4', filesizeFormatted: '25 MB' },
    ],
    audio: [
      { formatId: '251', codec: 'opus', bitrate: 160, bitrateFormatted: '160 kbps', ext: 'opus', language: 'ru', filesizeFormatted: '4 MB' },
      { formatId: '140', codec: 'aac', bitrate: 128, bitrateFormatted: '128 kbps', ext: 'm4a', language: 'en', filesizeFormatted: '3 MB' },
    ],
    subtitles: [],
  },
  selectedCategories: { video: true, audio: true, subtitles: false, description: false, thumbnail: false },
  selectedVideoFormatId: 'v2160',
  selectedAudioFormatId: '251',
  selectedSubtitleLanguages: [],
});

describe('Engine Fixes v4: Audio Format Routing, Default Settings, Apple MP4 & Speed Aggregator', () => {
  it('honors selected numeric audio formatId and target container instead of falling back to mp3-320', () => {
    const opusArgs = buildAudioDownloadArgs('251|opus-best');
    expect(opusArgs).toContain('-f');
    expect(opusArgs).toContain('251/bestaudio');
    expect(opusArgs).toContain('opus');

    const m4aArgs = buildAudioDownloadArgs('140|m4a-best');
    expect(m4aArgs).toContain('140/bestaudio');
    expect(m4aArgs).toContain('m4a');

    const mp3Args = buildAudioDownloadArgs('251|mp3-256');
    expect(mp3Args).toContain('251/bestaudio');
    expect(mp3Args).toContain('mp3');
    expect(mp3Args).toContain('256k');
  });

  it('builds Apple/QuickTime-compatible MP4 args preferring AAC (m4a) audio over Opus', () => {
    const appleArgs = buildVideoDownloadArgs('137', true);
    expect(appleArgs).toContain('137+bestaudio[ext=m4a]/137+bestaudio/best');
    expect(appleArgs).toContain('--merge-output-format');
    expect(appleArgs).toContain('mp4');

    const standardArgs = buildVideoDownloadArgs('137', false);
    expect(standardArgs).toContain('137+bestaudio/best');
  });

  it('applies user defaultVideoRes and defaultAudioFormat settings to newly scraped packages', () => {
    const pkg = makePkg();
    const applied = applyDefaultSelectionToPackage(pkg, DEFAULT_CATEGORY_SELECTION, {
      defaultVideoRes: '720p',
      defaultAudioFormat: 'm4a-best',
    });
    expect(applied.selectedVideoFormatId).toBe('v720');
    expect(applied.selectedAudioFormatId).toBe('140');
  });

  it('attaches customOutputDir and audio format spec in buildPackageTasks', () => {
    const pkg = makePkg();
    const { tasks } = buildPackageTasks(pkg, '/Users/test/Desktop', 'm4a-best');
    expect(tasks).toHaveLength(2);
    expect(tasks[0].customOutputDir).toBe('/Users/test/Desktop');
    expect(tasks[1].formatDetail).toBe('251|m4a-best');
    expect(tasks[1].customOutputDir).toBe('/Users/test/Desktop');
  });

  it('parses yt-dlp speed strings and aggregates total speed cleanly', () => {
    const s1 = parseSpeedToBytesPerSec('5.50MiB/s');
    const s2 = parseSpeedToBytesPerSec('512.00KiB/s');
    expect(s1).toBeGreaterThan(5_000_000);
    expect(s2).toBeGreaterThan(500_000);
    expect(formatTotalSpeed(s1 + s2)).toBe('6.0 МБ/с');
    expect(formatTotalSpeed(0)).toBe('');
  });
});
