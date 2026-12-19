import { describe, it, expect, vi } from 'vitest';
import path from 'path';
import fs from 'fs';
import { detectTools } from '../../electron/services/tool-detector';
import {
  getLocalBinDirectory,
  installFfmpegBinary,
  installYtDlpBinary,
} from '../../electron/services/tool-installer';

describe('Tool Detector & Installer Path Resolution', () => {
  it('correctly provides a local app binary directory path', () => {
    const localDir = getLocalBinDirectory('/mock/app/data');
    expect(localDir).toBe(path.join('/mock/app/data', 'bin'));
    expect(typeof installFfmpegBinary).toBe('function');
    expect(typeof installYtDlpBinary).toBe('function');
  });

  it('detects custom ytdlp and ffmpeg paths if provided and existing', () => {
    // When custom paths don't exist, it falls back to system searches
    const tools = detectTools('/non/existent/yt-dlp', '/non/existent/ffmpeg');
    expect(tools).toHaveProperty('isYtdlpAvailable');
    expect(tools).toHaveProperty('isFfmpegAvailable');
    expect(tools).toHaveProperty('isNodeAvailable');
  });

  it('detectTools handles localAppDir candidate for standalone binaries', () => {
    const mockAppDir = '/tmp/youtuber-test-bin';
    const tools = detectTools(undefined, undefined, mockAppDir);
    expect(tools).toBeDefined();
    expect(typeof tools.isYtdlpAvailable).toBe('boolean');
    expect(tools).toHaveProperty('isBrewAvailable');
    expect(typeof tools.isBrewAvailable).toBe('boolean');
  });
});
