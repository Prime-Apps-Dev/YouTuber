import { GrabberPackage, DownloadCategory } from '../types/grabber';

export interface CrawlQueueItem {
  id: string;
  url: string;
  status: 'pending' | 'crawling' | 'error';
  errorMessage?: string;
  addedAt: number;
}

export type CategorySelectionMap = Record<DownloadCategory, boolean>;
export type TriState = 'checked' | 'indeterminate' | 'unchecked';

export const ALL_CATEGORIES: DownloadCategory[] = [
  'video',
  'audio',
  'subtitles',
  'description',
  'thumbnail',
];

export const DEFAULT_CATEGORY_SELECTION: CategorySelectionMap = {
  video: true,
  audio: false,
  subtitles: false,
  description: false,
  thumbnail: false,
};

/**
 * Pure immutability helper for updating a single package in an array
 */
export function updatePackage(
  packages: GrabberPackage[],
  packageId: string,
  updater: (pkg: GrabberPackage) => GrabberPackage
): GrabberPackage[] {
  return packages.map((pkg) => (pkg.id === packageId ? updater(pkg) : pkg));
}

export { isSupportedVideoUrl, extractSupportedUrls, extractYouTubeUrls } from './urlUtils';

/**
 * Creates safe fallback storage for zustand persist across SSR, Node tests, and Electron
 */
export function getSafeStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  const memoryStore = new Map<string, string>();
  return {
    getItem: (key: string) => memoryStore.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memoryStore.set(key, value);
    },
    removeItem: (key: string) => {
      memoryStore.delete(key);
    },
  };
}

/**
 * Creates a debounced wrapper around localStorage so rapid progress updates
 * or batch mutations never block the renderer main thread with synchronous JSON writes.
 */
export function getDebouncedStorage(delayMs = 300) {
  const baseStorage = getSafeStorage();
  const pendingValues = new Map<string, string>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  return {
    getItem: (key: string) => {
      if (pendingValues.has(key)) {
        return pendingValues.get(key) ?? null;
      }
      return baseStorage.getItem(key);
    },
    setItem: (key: string, value: string) => {
      pendingValues.set(key, value);
      const existing = timers.get(key);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        timers.delete(key);
        const latest = pendingValues.get(key);
        pendingValues.delete(key);
        if (latest !== undefined) {
          try {
            baseStorage.setItem(key, latest);
          } catch {}
        }
      }, delayMs);
      timers.set(key, timer);
    },
    removeItem: (key: string) => {
      const existing = timers.get(key);
      if (existing) {
        clearTimeout(existing);
        timers.delete(key);
      }
      pendingValues.delete(key);
      try {
        baseStorage.removeItem(key);
      } catch {}
    },
  };
}

/**
 * Pure helper for consuming categories and purging empty packages
 */
export function consumePackageCategories(
  packages: GrabberPackage[],
  packageId: string,
  consumedCategories: DownloadCategory[]
): { updatedPackages: GrabberPackage[]; fullyConsumedTitle?: string } {
  const updatedPackages: GrabberPackage[] = [];
  let fullyConsumedTitle: string | undefined;

  for (const pkg of packages) {
    if (pkg.id !== packageId) {
      updatedPackages.push(pkg);
      continue;
    }

    const newAvail = { ...pkg.availableCategories };
    const newSel = { ...pkg.selectedCategories };

    for (const cat of consumedCategories) {
      newAvail[cat] = false;
      newSel[cat] = false;
    }

    const hasRemaining = Object.values(newAvail).some((v) => v === true);

    if (hasRemaining) {
      updatedPackages.push({
        ...pkg,
        availableCategories: newAvail,
        selectedCategories: newSel,
        hasConsumedCategories: true,
      });
    } else {
      fullyConsumedTitle = pkg.title;
    }
  }

  return { updatedPackages, fullyConsumedTitle };
}

/**
 * Computes tri-state checkbox state ('checked' | 'indeterminate' | 'unchecked')
 * for every category across current packages (or default selection when empty).
 */
export function computeCategoryTriStates(
  packages: GrabberPackage[],
  defaultSelection: CategorySelectionMap
): Record<DownloadCategory, TriState> {
  const result = {} as Record<DownloadCategory, TriState>;

  for (const cat of ALL_CATEGORIES) {
    if (packages.length === 0) {
      result[cat] = defaultSelection[cat] ? 'checked' : 'unchecked';
      continue;
    }

    const eligible = packages.filter((p) => p.availableCategories[cat]);
    if (eligible.length === 0) {
      result[cat] = 'unchecked';
      continue;
    }

    const selectedCount = eligible.filter((p) => p.selectedCategories[cat]).length;
    if (selectedCount === 0) {
      result[cat] = 'unchecked';
    } else if (selectedCount === eligible.length) {
      result[cat] = 'checked';
    } else {
      result[cat] = 'indeterminate';
    }
  }

  return result;
}

/**
 * Toggles a single category across all packages (checked -> unchecked; unchecked/indeterminate -> checked)
 * and updates defaultSelection in real time so newly scraped links inherit the choice.
 */
export function toggleCategoryAcrossPackages(
  packages: GrabberPackage[],
  category: DownloadCategory,
  defaultSelection: CategorySelectionMap
): { packages: GrabberPackage[]; nextDefaults: CategorySelectionMap } {
  const states = computeCategoryTriStates(packages, defaultSelection);
  const nextChecked = states[category] !== 'checked';

  const nextDefaults: CategorySelectionMap = {
    ...defaultSelection,
    [category]: nextChecked,
  };

  const nextPackages = packages.map((pkg) => ({
    ...pkg,
    selectedCategories: {
      ...pkg.selectedCategories,
      [category]: pkg.availableCategories[category] ? nextChecked : false,
    },
  }));

  return { packages: nextPackages, nextDefaults };
}

/**
 * Applies real-time default category selection AND user's default video/audio quality settings
 * to a newly scraped package.
 */
export function applyDefaultSelectionToPackage(
  pkg: GrabberPackage,
  defaultSelection: CategorySelectionMap,
  qualityPrefs?: { defaultVideoRes?: string; defaultAudioFormat?: string }
): GrabberPackage {
  let selectedVideoFormatId = pkg.selectedVideoFormatId;
  let selectedAudioFormatId = pkg.selectedAudioFormatId;

  // Apply defaultVideoRes setting (e.g. '1080p', '720p', '2160p', 'best')
  if (qualityPrefs?.defaultVideoRes && pkg.streams.video.length > 0) {
    const resStr = qualityPrefs.defaultVideoRes.toLowerCase();
    const targetHeight = resStr === 'best' ? 9999 : parseInt(resStr.replace(/\D/g, ''), 10) || 1080;
    const sorted = [...pkg.streams.video].sort((a, b) => b.height - a.height);
    const chosen = sorted.find((v) => v.height <= targetHeight) || sorted[sorted.length - 1];
    if (chosen) selectedVideoFormatId = chosen.formatId;
  }

  // Apply defaultAudioFormat setting (e.g. 'm4a-best', 'opus-best', 'mp3-320', 'mp3-256')
  if (qualityPrefs?.defaultAudioFormat && pkg.streams.audio.length > 0) {
    const fmt = qualityPrefs.defaultAudioFormat.toLowerCase();
    const exactMatch = pkg.streams.audio.find((a) => a.formatId.toLowerCase() === fmt);
    if (exactMatch) {
      selectedAudioFormatId = exactMatch.formatId;
    } else {
      const sorted = [...pkg.streams.audio].sort((a, b) => b.bitrate - a.bitrate);
      if (fmt.includes('m4a') || fmt.includes('aac')) {
        const aac = sorted.find((a) => a.ext === 'm4a' || a.codec.toLowerCase().includes('aac') || a.codec.toLowerCase().includes('mp4a'));
        selectedAudioFormatId = (aac || sorted[0]).formatId;
      } else if (fmt.includes('opus')) {
        const opus = sorted.find((a) => a.ext === 'opus' || a.codec.toLowerCase().includes('opus'));
        selectedAudioFormatId = (opus || sorted[0]).formatId;
      } else {
        selectedAudioFormatId = sorted[0].formatId;
      }
    }
  }

  return {
    ...pkg,
    selectedVideoFormatId,
    selectedAudioFormatId,
    selectedCategories: {
      video: pkg.availableCategories.video && defaultSelection.video,
      audio: pkg.availableCategories.audio && defaultSelection.audio,
      subtitles: pkg.availableCategories.subtitles && defaultSelection.subtitles,
      description: pkg.availableCategories.description && defaultSelection.description,
      thumbnail: pkg.availableCategories.thumbnail && defaultSelection.thumbnail,
    },
  };
}

/**
 * Builds deduplicated CrawlQueueItems from a list of URLs.
 */
export function buildCrawlItemsFromUrls(
  urls: string[],
  existingQueue: CrawlQueueItem[],
  existingPackages: GrabberPackage[]
): CrawlQueueItem[] {
  const seen = new Set<string>([
    ...existingQueue.map((i) => i.url),
    ...existingPackages.map((p) => p.url),
  ]);
  const now = Date.now();
  const items: CrawlQueueItem[] = [];

  urls.forEach((rawUrl, idx) => {
    const u = rawUrl.trim();
    if (!u || seen.has(u)) return;
    seen.add(u);
    items.push({
      id: `crawl-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      url: u,
      status: 'pending',
      addedAt: now + idx,
    });
  });

  return items;
}

/**
 * Pure helper to move a single package back into the crawlQueue for fresh re-parsing.
 */
export function buildReparsePackageState(
  packages: GrabberPackage[],
  crawlQueue: CrawlQueueItem[],
  packageId: string
): { packages: GrabberPackage[]; crawlQueue: CrawlQueueItem[] } | null {
  const pkg = packages.find((p) => p.id === packageId);
  if (!pkg) return null;
  return {
    packages: packages.filter((p) => p.id !== packageId),
    crawlQueue: [
      {
        id: `reparse-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: pkg.url,
        status: 'pending',
        addedAt: Date.now(),
      },
      ...crawlQueue.filter((i) => i.url !== pkg.url),
    ],
  };
}

/**
 * Pure helper to re-enqueue all packages that had at least one category consumed.
 */
export function buildReparseConsumedState(
  packages: GrabberPackage[],
  crawlQueue: CrawlQueueItem[]
): { packages: GrabberPackage[]; crawlQueue: CrawlQueueItem[]; count: number } | null {
  const targets = packages.filter((p) => p.hasConsumedCategories);
  if (targets.length === 0) return null;
  const targetIds = new Set(targets.map((p) => p.id));
  const now = Date.now();
  const newItems: CrawlQueueItem[] = targets.map((p, idx) => ({
    id: `reparse-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    url: p.url,
    status: 'pending',
    addedAt: now + idx,
  }));
  return {
    packages: packages.filter((p) => !targetIds.has(p.id)),
    crawlQueue: [...newItems, ...crawlQueue],
    count: targets.length,
  };
}

/**
 * Pure helper to set all available categories on a single package.
 */
export function setSinglePackageAllCategories(pkg: GrabberPackage, select: boolean): GrabberPackage {
  return {
    ...pkg,
    selectedCategories: {
      video: pkg.availableCategories.video ? select : false,
      audio: pkg.availableCategories.audio ? select : false,
      subtitles: pkg.availableCategories.subtitles ? select : false,
      description: pkg.availableCategories.description ? select : false,
      thumbnail: pkg.availableCategories.thumbnail ? select : false,
    },
  };
}

/**
 * Sets video format across all packages to the highest available resolution <= targetHeight.
 */
export function applyVideoQualityAcrossPackages(
  packages: GrabberPackage[],
  targetHeight: number
): GrabberPackage[] {
  return packages.map((pkg) => {
    const videos = pkg.streams.video;
    if (!videos || videos.length === 0) return pkg;
    const sorted = [...videos].sort((a, b) => b.height - a.height);
    const chosen = sorted.find((v) => v.height <= targetHeight) || sorted[sorted.length - 1];
    return { ...pkg, selectedVideoFormatId: chosen.formatId };
  });
}

/**
 * Sets audio format across all packages to the highest available bitrate <= targetBitrate.
 */
export function applyAudioBitrateAcrossPackages(
  packages: GrabberPackage[],
  targetBitrate: number
): GrabberPackage[] {
  return packages.map((pkg) => {
    const audios = pkg.streams.audio;
    if (!audios || audios.length === 0) return pkg;
    const sorted = [...audios].sort((a, b) => b.bitrate - a.bitrate);
    const chosen = sorted.find((a) => a.bitrate <= targetBitrate) || sorted[sorted.length - 1];
    return { ...pkg, selectedAudioFormatId: chosen.formatId };
  });
}

/**
 * Formats total approximate bytes into human-readable Russian string.
 */
export function formatTotalBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} ГБ`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
  }
  return `${Math.round(bytes / 1024)} КБ`;
}

/**
 * Computes total selected file count and approximate download size across all packages.
 */
export function computeSelectedSummary(packages: GrabberPackage[]): {
  totalFiles: number;
  totalBytesApprox: number;
  formattedSize: string;
} {
  let totalFiles = 0;
  let totalBytesApprox = 0;

  for (const pkg of packages) {
    if (pkg.selectedCategories.video && pkg.availableCategories.video) {
      totalFiles += 1;
      const v = pkg.streams.video.find((s) => s.formatId === pkg.selectedVideoFormatId);
      if (v?.filesizeApprox) totalBytesApprox += v.filesizeApprox;
    }
    if (pkg.selectedCategories.audio && pkg.availableCategories.audio) {
      totalFiles += 1;
      const a = pkg.streams.audio.find((s) => s.formatId === pkg.selectedAudioFormatId);
      if (a?.filesizeApprox) totalBytesApprox += a.filesizeApprox;
    }
    if (pkg.selectedCategories.subtitles && pkg.availableCategories.subtitles) {
      totalFiles += Math.max(pkg.selectedSubtitleLanguages.length, 0);
    }
    if (pkg.selectedCategories.description && pkg.availableCategories.description) {
      totalFiles += 1;
    }
    if (pkg.selectedCategories.thumbnail && pkg.availableCategories.thumbnail) {
      totalFiles += 1;
    }
  }

  return {
    totalFiles,
    totalBytesApprox,
    formattedSize: formatTotalBytes(totalBytesApprox),
  };
}

/**
 * Pure helper for batch selecting categories across all packages
 */
export function applyCategorySelection(
  packages: GrabberPackage[],
  category: DownloadCategory | 'all'
): GrabberPackage[] {
  return packages.map((pkg) => {
    if (category === 'all') {
      return {
        ...pkg,
        selectedCategories: {
          video: pkg.availableCategories.video,
          audio: pkg.availableCategories.audio,
          subtitles: pkg.availableCategories.subtitles,
          description: pkg.availableCategories.description,
          thumbnail: pkg.availableCategories.thumbnail,
        },
      };
    }
    return {
      ...pkg,
      selectedCategories: {
        ...pkg.selectedCategories,
        [category]: pkg.availableCategories[category],
      },
    };
  });
}

/**
 * Pure helper to deselect all categories across all packages
 */
export function deselectAllPackageCategories(packages: GrabberPackage[]): GrabberPackage[] {
  return packages.map((pkg) => ({
    ...pkg,
    selectedCategories: {
      video: false,
      audio: false,
      subtitles: false,
      description: false,
      thumbnail: false,
    },
  }));
}

