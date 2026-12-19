import { GrabberPackage, DownloadCategory } from '../../types/grabber';
import { DownloadTask } from '../../types/download';

export interface PackageBuildResult {
  tasks: DownloadTask[];
  consumedCategories: DownloadCategory[];
}

/**
 * Pure builder function extracting ready-to-download tasks from selected categories
 * in a LinkGrabber package. Follows DRY and ensures zero state leaks.
 */
export function buildPackageTasks(
  pkg: GrabberPackage,
  customOutputDir?: string,
  defaultAudioFormat?: string
): PackageBuildResult {
  const tasks: DownloadTask[] = [];
  const consumedCategories: DownloadCategory[] = [];
  const outOverride = customOutputDir?.trim() || undefined;

  const hasTimeRange = Boolean(pkg.timeRange && (pkg.timeRange.start || pkg.timeRange.end));
  const timeSuffix = hasTimeRange
    ? ` [${pkg.timeRange?.start || '00:00:00'} - ${pkg.timeRange?.end || 'конец'}]`
    : '';

  // 1. Video (Combined MP4 with audio muxed)
  if (pkg.selectedCategories.video && pkg.availableCategories.video) {
    const selectedVideo =
      pkg.streams.video.find((v) => v.formatId === pkg.selectedVideoFormatId) || pkg.streams.video[0];
    tasks.push({
      id: `${pkg.id}-video-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      packageId: pkg.id,
      url: pkg.url,
      title: pkg.title,
      channel: pkg.channel,
      thumbnailUrl: pkg.thumbnailUrl,
      category: 'video',
      categoryLabel: `Видео ${selectedVideo?.resolution || 'HD'} (MP4 + Аудио)${timeSuffix}`,
      formatDetail: pkg.selectedVideoFormatId,
      destinationPath: '',
      destinationFilename: '',
      customOutputDir: outOverride,
      timeRange: hasTimeRange ? pkg.timeRange : undefined,
      status: 'queued',
      progressPercent: 0,
      downloadSpeed: 'Ожидание...',
      eta: '--:--',
      downloadedBytes: 0,
      totalBytes: selectedVideo?.filesizeApprox || 0,
      downloadedFormatted: '0 MB',
      totalFormatted: selectedVideo?.filesizeFormatted || 'н/д',
      createdAt: Date.now(),
    });
    consumedCategories.push('video');
  }

  // 2. Audio (Independent high-quality audio stream)
  if (pkg.selectedCategories.audio && pkg.availableCategories.audio) {
    const selectedAudio =
      pkg.streams.audio.find((a) => a.formatId === pkg.selectedAudioFormatId) || pkg.streams.audio[0];
    const targetAudioSpec = defaultAudioFormat || (selectedAudio?.ext ? `${selectedAudio.ext}-best` : 'mp3-320');
    const audioFormatDetail = selectedAudio?.formatId
      ? `${selectedAudio.formatId}|${targetAudioSpec}`
      : targetAudioSpec;
    tasks.push({
      id: `${pkg.id}-audio-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      packageId: pkg.id,
      url: pkg.url,
      title: pkg.title,
      channel: pkg.channel,
      thumbnailUrl: pkg.thumbnailUrl,
      category: 'audio',
      categoryLabel: `Аудио ${selectedAudio?.codec.toUpperCase()} (${selectedAudio?.bitrateFormatted})${timeSuffix}`,
      formatDetail: audioFormatDetail,
      destinationPath: '',
      destinationFilename: '',
      customOutputDir: outOverride,
      timeRange: hasTimeRange ? pkg.timeRange : undefined,
      status: 'queued',
      progressPercent: 0,
      downloadSpeed: 'Ожидание...',
      eta: '--:--',
      downloadedBytes: 0,
      totalBytes: selectedAudio?.filesizeApprox || 0,
      downloadedFormatted: '0 MB',
      totalFormatted: selectedAudio?.filesizeFormatted || 'н/д',
      createdAt: Date.now(),
    });
    consumedCategories.push('audio');
  }

  // 3. Subtitles
  if (pkg.selectedCategories.subtitles && pkg.availableCategories.subtitles) {
    const langs = pkg.selectedSubtitleLanguages.length > 0 ? pkg.selectedSubtitleLanguages.join(',') : 'ru,en';
    tasks.push({
      id: `${pkg.id}-subs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      packageId: pkg.id,
      url: pkg.url,
      title: pkg.title,
      channel: pkg.channel,
      thumbnailUrl: pkg.thumbnailUrl,
      category: 'subtitles',
      categoryLabel: `Субтитры (${langs.toUpperCase()})`,
      formatDetail: langs,
      destinationPath: '',
      destinationFilename: '',
      customOutputDir: outOverride,
      status: 'queued',
      progressPercent: 0,
      downloadSpeed: 'Ожидание...',
      eta: '--:--',
      downloadedBytes: 0,
      totalBytes: 50 * 1024,
      downloadedFormatted: '0 KB',
      totalFormatted: '50 KB',
      createdAt: Date.now(),
    });
    consumedCategories.push('subtitles');
  }

  // 4. Description
  if (pkg.selectedCategories.description && pkg.availableCategories.description) {
    tasks.push({
      id: `${pkg.id}-desc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      packageId: pkg.id,
      url: pkg.url,
      title: pkg.title,
      channel: pkg.channel,
      thumbnailUrl: pkg.thumbnailUrl,
      category: 'description',
      categoryLabel: 'Описание (.txt)',
      formatDetail: pkg.streams.description?.text || '',
      destinationPath: '',
      destinationFilename: '',
      customOutputDir: outOverride,
      status: 'queued',
      progressPercent: 0,
      downloadSpeed: 'Ожидание...',
      eta: '--:--',
      downloadedBytes: 0,
      totalBytes: 10 * 1024,
      downloadedFormatted: '0 KB',
      totalFormatted: '10 KB',
      createdAt: Date.now(),
    });
    consumedCategories.push('description');
  }

  // 5. Thumbnail
  if (pkg.selectedCategories.thumbnail && pkg.availableCategories.thumbnail) {
    tasks.push({
      id: `${pkg.id}-thumb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      packageId: pkg.id,
      url: pkg.url,
      title: pkg.title,
      channel: pkg.channel,
      thumbnailUrl: pkg.thumbnailUrl,
      category: 'thumbnail',
      categoryLabel: `Обложка (${pkg.streams.thumbnail?.resolution || 'HD'})`,
      formatDetail: pkg.thumbnailUrl,
      destinationPath: '',
      destinationFilename: '',
      customOutputDir: outOverride,
      status: 'queued',
      progressPercent: 0,
      downloadSpeed: 'Ожидание...',
      eta: '--:--',
      downloadedBytes: 0,
      totalBytes: 250 * 1024,
      downloadedFormatted: '0 KB',
      totalFormatted: '250 KB',
      createdAt: Date.now(),
    });
    consumedCategories.push('thumbnail');
  }

  return { tasks, consumedCategories };
}
