import { describe, it, expect } from 'vitest';
import { defaultSettings } from '../types/settings';
import { useDownloadStore } from '../store/useDownloadStore';
import { checkYtDlpLatestVersion } from '../../electron/services/tool-installer';

describe('Updater, Cookies Default & Clear All Actions', () => {
  it('has browserForCookies set to none by default', () => {
    expect(defaultSettings.browserForCookies).toBe('none');
    expect(defaultSettings.autoClipboardWatch).toBe(true);
    expect(defaultSettings.autoStartDownloads).toBe(false);
  });

  it('exposes checkYtDlpLatestVersion helper function', () => {
    expect(typeof checkYtDlpLatestVersion).toBe('function');
  });

  it('provides clearAll, retryTask and retryAllFailed methods in useDownloadStore', () => {
    const store = useDownloadStore.getState();
    expect(typeof store.clearAll).toBe('function');
    expect(typeof store.retryTask).toBe('function');
    expect(typeof store.retryAllFailed).toBe('function');
  });
});

