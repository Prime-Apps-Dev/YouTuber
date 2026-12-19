import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { GrabberPackage, DownloadCategory } from '../types/grabber';
import { toast } from 'sonner';
import { useSettingsStore } from './useSettingsStore';
import { useDownloadStore } from './useDownloadStore';
import { buildPackageTasks } from '../features/grabber/buildPackageTasks';
import { formatUserFriendlyYtDlpError } from '../../electron/services/ytdlp-strategies';
import {
  extractSupportedUrls,
  getDebouncedStorage,
  consumePackageCategories,
  applyCategorySelection,
  deselectAllPackageCategories,
  toggleCategoryAcrossPackages,
  applyDefaultSelectionToPackage,
  buildCrawlItemsFromUrls,
  buildReparsePackageState,
  buildReparseConsumedState,
  setSinglePackageAllCategories,
  applyVideoQualityAcrossPackages,
  applyAudioBitrateAcrossPackages,
  updatePackage,
  DEFAULT_CATEGORY_SELECTION,
  CategorySelectionMap,
  CrawlQueueItem,
} from './grabberUtils';

export type { CrawlQueueItem, CategorySelectionMap };

const MAX_CONCURRENT_CRAWLS = 3;

interface GrabberStore {
  packages: GrabberPackage[];
  crawlQueue: CrawlQueueItem[];
  isScraping: boolean;
  scrapeStatus: string;
  defaultSelectedCategories: CategorySelectionMap;
  enqueueUrl: (rawText: string) => void;
  enqueueUrls: (urls: string[], silent?: boolean) => void;
  retryCrawl: (id: string) => void;
  removeCrawlItem: (id: string) => void;
  clearCrawlQueue: () => void;
  removePackage: (id: string) => void;
  clearPackages: () => void;
  restoreSnapshot: (packages: GrabberPackage[], crawlQueue: CrawlQueueItem[]) => void;
  reparsePackage: (packageId: string) => void;
  reparseAllConsumed: () => void;
  toggleCategory: (packageId: string, category: DownloadCategory) => void;
  setVideoFormat: (packageId: string, formatId: string) => void;
  setAudioFormat: (packageId: string, formatId: string) => void;
  setVideoQualityAcrossAll: (targetHeight: number) => void;
  setAudioBitrateAcrossAll: (targetBitrate: number) => void;
  setTimeRange: (packageId: string, timeRange?: { start?: string; end?: string }) => void;
  toggleSubtitleLanguage: (packageId: string, langCode: string) => void;
  setAllCategorySelection: (packageId: string, select: boolean) => void;
  deselectAllPackages: () => void;
  selectAllPackages: () => void;
  selectCategoryAcrossPackages: (category: DownloadCategory | 'all') => void;
  toggleCategoryAcrossAll: (category: DownloadCategory) => void;
  consumeCategories: (packageId: string, consumedCategories: DownloadCategory[]) => void;
  processNextCrawl: () => Promise<void>;
}

export const useGrabberStore = create<GrabberStore>()(
  persist(
    (set, get) => ({
      packages: [],
      crawlQueue: [],
      isScraping: false,
      scrapeStatus: '',
      defaultSelectedCategories: { ...DEFAULT_CATEGORY_SELECTION },

      enqueueUrls: (urls, silent = false) => {
        const { crawlQueue, packages } = get();
        const newItems = buildCrawlItemsFromUrls(urls, crawlQueue, packages);
        if (newItems.length === 0) {
          if (!silent && urls.length > 0) toast.info('Ссылка уже добавлена или проанализирована');
          return;
        }
        set((s) => ({ crawlQueue: [...s.crawlQueue, ...newItems] }));
        if (!silent) {
          toast.info(`В очередь анализа добавлено: ${newItems.length} ${newItems.length === 1 ? 'ссылка' : 'ссылок'}`);
        }
        void get().processNextCrawl();
      },

      enqueueUrl: (rawText) => {
        const urls = extractSupportedUrls(rawText);
        if (urls.length === 0) {
          const trimmed = rawText.trim();
          if (/^https?:\/\/\S+/i.test(trimmed)) {
            urls.push(trimmed);
          } else {
            toast.error('Пожалуйста, введите корректную ссылку (https://...)');
            return;
          }
        }
        get().enqueueUrls(urls);
      },

      processNextCrawl: async () => {
        const currentQueue = get().crawlQueue;
        const activeCount = currentQueue.filter((i) => i.status === 'crawling').length;
        const availableSlots = MAX_CONCURRENT_CRAWLS - activeCount;
        if (availableSlots <= 0) return;

        const nextItems = currentQueue.filter((i) => i.status === 'pending').slice(0, availableSlots);
        if (nextItems.length === 0) return;

        const nextIds = new Set(nextItems.map((i) => i.id));
        set((s) => ({
          isScraping: true,
          scrapeStatus: `Анализ (${activeCount + nextItems.length})...`,
          crawlQueue: s.crawlQueue.map((i) => (nextIds.has(i.id) ? { ...i, status: 'crawling' } : i)),
        }));

        await Promise.all(
          nextItems.map(async (item) => {
            try {
              if (!window.electron?.scrapeUrl) throw new Error('Electron API недоступен в текущем окружении');
              const rawPkg = await window.electron.scrapeUrl(item.url);
              const { settings } = useSettingsStore.getState();
              const pkg = applyDefaultSelectionToPackage(rawPkg, get().defaultSelectedCategories, settings);

              set((s) => {
                const remainingQueue = s.crawlQueue.filter((i) => i.id !== item.id);
                const stillActive = remainingQueue.some((i) => i.status === 'crawling');
                return {
                  isScraping: stillActive,
                  scrapeStatus: stillActive ? s.scrapeStatus : '',
                  packages: [pkg, ...s.packages.filter((p) => p.id !== pkg.id)],
                  crawlQueue: remainingQueue,
                };
              });
              toast.success(`Готово: ${pkg.title}`);

              if (settings?.autoStartDownloads) {
                const { tasks, consumedCategories } = buildPackageTasks(pkg);
                if (tasks.length > 0) {
                  useDownloadStore.getState().addTasks(tasks);
                  get().consumeCategories(pkg.id, consumedCategories);
                  toast.success(`«${pkg.title}» автоматически отправлено в загрузку`);
                }
              }
            } catch (err: any) {
              const friendlyMsg = formatUserFriendlyYtDlpError(err?.message || 'Ошибка парсинга');
              set((s) => {
                const updatedQueue = s.crawlQueue.map((i) =>
                  i.id === item.id ? { ...i, status: 'error' as const, errorMessage: friendlyMsg } : i
                );
                const stillActive = updatedQueue.some((i) => i.status === 'crawling');
                return { isScraping: stillActive, scrapeStatus: stillActive ? s.scrapeStatus : '', crawlQueue: updatedQueue };
              });
              toast.error(friendlyMsg);
            }
            setTimeout(() => void get().processNextCrawl(), 150);
          })
        );
      },

      retryCrawl: (id) => {
        set((s) => ({ crawlQueue: s.crawlQueue.map((i) => (i.id === id ? { ...i, status: 'pending', errorMessage: undefined } : i)) }));
        void get().processNextCrawl();
      },
      removeCrawlItem: (id) => set((s) => ({ crawlQueue: s.crawlQueue.filter((i) => i.id !== id) })),
      clearCrawlQueue: () => set({ crawlQueue: [] }),
      removePackage: (id) => set((s) => ({ packages: s.packages.filter((p) => p.id !== id) })),
      clearPackages: () => set({ packages: [], crawlQueue: [] }),
      restoreSnapshot: (packages, crawlQueue) => {
        set({ packages, crawlQueue });
        if (crawlQueue.some((i) => i.status === 'pending')) void get().processNextCrawl();
      },
      setVideoQualityAcrossAll: (targetHeight) =>
        set((s) => ({ packages: applyVideoQualityAcrossPackages(s.packages, targetHeight) })),
      setAudioBitrateAcrossAll: (targetBitrate) =>
        set((s) => ({ packages: applyAudioBitrateAcrossPackages(s.packages, targetBitrate) })),

      reparsePackage: (packageId) => {
        const next = buildReparsePackageState(get().packages, get().crawlQueue, packageId);
        if (!next) return;
        set(next);
        void get().processNextCrawl();
      },

      reparseAllConsumed: () => {
        const next = buildReparseConsumedState(get().packages, get().crawlQueue);
        if (!next) return;
        set({ packages: next.packages, crawlQueue: next.crawlQueue });
        toast.info(`Повторный анализ запущен для ${next.count} ссылок`);
        void get().processNextCrawl();
      },

      toggleCategory: (packageId, category) =>
        set((s) => ({
          packages: updatePackage(s.packages, packageId, (p) => ({
            ...p,
            selectedCategories: { ...p.selectedCategories, [category]: !p.selectedCategories[category] },
          })),
        })),
      setVideoFormat: (packageId, formatId) =>
        set((s) => ({ packages: updatePackage(s.packages, packageId, (p) => ({ ...p, selectedVideoFormatId: formatId })) })),
      setAudioFormat: (packageId, formatId) =>
        set((s) => ({ packages: updatePackage(s.packages, packageId, (p) => ({ ...p, selectedAudioFormatId: formatId })) })),
      setTimeRange: (packageId, timeRange) =>
        set((s) => ({ packages: updatePackage(s.packages, packageId, (p) => ({ ...p, timeRange })) })),
      toggleSubtitleLanguage: (packageId, langCode) =>
        set((s) => ({
          packages: updatePackage(s.packages, packageId, (p) => ({
            ...p,
            selectedSubtitleLanguages: p.selectedSubtitleLanguages.includes(langCode)
              ? p.selectedSubtitleLanguages.filter((c) => c !== langCode)
              : [...p.selectedSubtitleLanguages, langCode],
          })),
        })),
      setAllCategorySelection: (packageId, select) =>
        set((s) => ({ packages: updatePackage(s.packages, packageId, (p) => setSinglePackageAllCategories(p, select)) })),

      deselectAllPackages: () =>
        set((s) => ({
          packages: deselectAllPackageCategories(s.packages),
          defaultSelectedCategories: { video: false, audio: false, subtitles: false, description: false, thumbnail: false },
        })),
      selectCategoryAcrossPackages: (category) =>
        set((s) => ({
          packages: applyCategorySelection(s.packages, category),
          defaultSelectedCategories:
            category === 'all'
              ? { video: true, audio: true, subtitles: true, description: true, thumbnail: true }
              : { ...s.defaultSelectedCategories, [category]: true },
        })),
      toggleCategoryAcrossAll: (category) =>
        set((s) => {
          const { packages, nextDefaults } = toggleCategoryAcrossPackages(s.packages, category, s.defaultSelectedCategories);
          return { packages, defaultSelectedCategories: nextDefaults };
        }),
      selectAllPackages: () => get().selectCategoryAcrossPackages('all'),

      consumeCategories: (packageId, consumedCategories) =>
        set((s) => {
          const { updatedPackages, fullyConsumedTitle } = consumePackageCategories(s.packages, packageId, consumedCategories);
          if (fullyConsumedTitle) toast.success(`Пакет "${fullyConsumedTitle}" полностью перенесён в загрузки`);
          return { packages: updatedPackages };
        }),
    }),
    {
      name: 'youtuber-grabber-state',
      storage: createJSONStorage(() => getDebouncedStorage(300)),
      partialize: (state) => ({
        packages: state.packages,
        defaultSelectedCategories: state.defaultSelectedCategories,
        crawlQueue: state.crawlQueue.map((item) => (item.status === 'crawling' ? { ...item, status: 'pending' as const } : item)),
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.isScraping = false;
          state.scrapeStatus = '';
          setTimeout(() => {
            if (state.crawlQueue.some((i) => i.status === 'pending')) void state.processNextCrawl();
          }, 400);
        }
      },
    }
  )
);
