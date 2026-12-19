import { describe, it, expect } from 'vitest';
import { defaultSettings } from '../types/settings';
import { buildPackageTasks } from '../features/grabber/buildPackageTasks';
import { parseYtDlpOutput } from '../../electron/services/link-scraper';

describe('Table Toggle List and Theme Engine', () => {
  const sampleVideoInfo = {
    id: 'table-test-video',
    title: 'Compact Table View Test Video',
    uploader: 'Tech Channel',
    duration: 180,
    formats: [
      { format_id: '137', height: 1080, width: 1920, fps: 30, vcodec: 'avc1', acodec: 'none', filesize: 20000000 },
      { format_id: '251', height: null, width: null, fps: null, vcodec: 'none', acodec: 'opus', abr: 160, filesize: 3000000 },
    ],
  };

  it('provides dark theme by default in defaultSettings', () => {
    expect(defaultSettings.theme).toBe('dark');
  });

  it('allows building tasks for individual toggle list packages', () => {
    const pkg = parseYtDlpOutput(sampleVideoInfo, 'https://www.youtube.com/watch?v=table-test-video');
    pkg.selectedCategories.audio = true;
    const { tasks, consumedCategories } = buildPackageTasks(pkg);

    expect(tasks.length).toBeGreaterThan(0);
    expect(consumedCategories).toContain('video');
    expect(consumedCategories).toContain('audio');
    expect(tasks[0].title).toBe('Compact Table View Test Video');
  });

  it('retains selections when timecode range is configured in toggle list', () => {
    const pkg = parseYtDlpOutput(sampleVideoInfo, 'https://www.youtube.com/watch?v=table-test-video');
    pkg.timeRange = { start: '00:00:30', end: '00:02:00' };

    const { tasks } = buildPackageTasks(pkg);
    const videoTask = tasks.find(t => t.category === 'video');

    expect(videoTask).toBeDefined();
    expect(videoTask?.timeRange).toEqual({ start: '00:00:30', end: '00:02:00' });
    expect(videoTask?.categoryLabel).toContain('00:00:30 - 00:02:00');
  });
});
