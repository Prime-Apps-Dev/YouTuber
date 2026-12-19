import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { DownloadTask, DownloadStats } from '../types/download';
import { toast } from 'sonner';
import { getDebouncedStorage } from './grabberUtils';

interface DownloadStore {
  tasks: DownloadTask[];
  downloadedHistory: Record<string, number>;
  isInitialized: boolean;
  initListeners: () => void;
  addTasks: (tasks: DownloadTask[]) => Promise<void>;
  pauseTask: (id: string) => Promise<void>;
  resumeTask: (id: string) => Promise<void>;
  pauseAll: () => Promise<void>;
  resumeAll: () => Promise<void>;
  retryTask: (id: string) => Promise<void>;
  retryAllFailed: () => Promise<void>;
  cancelTask: (id: string) => Promise<void>;
  clearCompleted: () => Promise<void>;
  clearAll: () => Promise<void>;
  openFile: (filePath: string) => Promise<void>;
  showInFolder: (filePath: string) => Promise<void>;
  recordCompletedTasks: (tasks: DownloadTask[]) => void;
  isPreviouslyDownloaded: (packageId: string, url: string) => boolean;
  getStats: () => DownloadStats;
}

export const useDownloadStore = create<DownloadStore>()(
  persist(
    (set, get) => ({
      tasks: [],
      downloadedHistory: {},
      isInitialized: false,

      initListeners: async () => {
        if (get().isInitialized || !window.electron) return;

        window.electron.onDownloadProgress((updatedTask) => {
          set((state) => ({
            tasks: state.tasks.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t)),
          }));
          if (updatedTask.status === 'completed') {
            get().recordCompletedTasks([updatedTask]);
          }
        });

        window.electron.onDownloadQueueUpdated((newQueue) => {
          set({ tasks: newQueue });
          get().recordCompletedTasks(newQueue);
        });

        try {
          const electronTasks = await window.electron.getDownloads();
          if (electronTasks && electronTasks.length > 0) {
            set({ tasks: electronTasks });
          } else {
            const currentTasks = get().tasks;
            if (currentTasks.length > 0) {
              await window.electron.syncDownloads(currentTasks);
            }
          }
        } catch {}

        set({ isInitialized: true });
      },

  addTasks: async (newTasks: DownloadTask[]) => {
    if (!newTasks.length) return;

    set((state) => ({
      tasks: [...newTasks, ...state.tasks],
    }));

    try {
      if (window.electron?.startDownloads) {
        await window.electron.startDownloads(newTasks);
        toast.success(`Добавлено в очередь: ${newTasks.length} ${newTasks.length === 1 ? 'файл' : 'файла(-ов)'}`);
      }
    } catch (err: any) {
      toast.error(`Ошибка добавления в загрузки: ${err.message}`);
    }
  },

  pauseTask: async (id: string) => {
    try {
      await window.electron?.pauseDownload(id);
    } catch (err: any) {
      toast.error(`Ошибка приостановки: ${err.message}`);
    }
  },

  resumeTask: async (id: string) => {
    try {
      await window.electron?.resumeDownload(id);
    } catch (err: any) {
      toast.error(`Ошибка возобновления: ${err.message}`);
    }
  },

  pauseAll: async () => {
    try {
      await window.electron?.pauseAll?.();
      toast.info('Все активные загрузки поставлены на паузу');
    } catch (err: any) {
      toast.error(`Ошибка паузы: ${err.message}`);
    }
  },

  resumeAll: async () => {
    try {
      await window.electron?.resumeAll?.();
      toast.success('Загрузки возобновлены');
    } catch (err: any) {
      toast.error(`Ошибка возобновления: ${err.message}`);
    }
  },

  retryTask: async (id: string) => {
    try {
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === id ? { ...t, status: 'queued', errorMessage: undefined, downloadSpeed: 'В очереди...' } : t
        ),
      }));
      await window.electron?.resumeDownload(id);
      toast.success('Задача перезапущена');
    } catch (err: any) {
      toast.error(`Ошибка перезапуска задачи: ${err.message}`);
    }
  },

  retryAllFailed: async () => {
    try {
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.status === 'error' ? { ...t, status: 'queued', errorMessage: undefined, downloadSpeed: 'В очереди...' } : t
        ),
      }));
      await window.electron?.retryAllFailed();
      toast.success('Все сбойные задачи перезапущены');
    } catch (err: any) {
      toast.error(`Ошибка перезапуска: ${err.message}`);
    }
  },

  cancelTask: async (id: string) => {
    try {
      await window.electron?.cancelDownload(id);
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
      }));
    } catch (err: any) {
      toast.error(`Ошибка отмены: ${err.message}`);
    }
  },

  clearCompleted: async () => {
    try {
      await window.electron?.clearCompleted();
      set((state) => ({
        tasks: state.tasks.filter((t) => t.status !== 'completed' && t.status !== 'error' && t.status !== 'cancelled'),
      }));
    } catch (err: any) {
      toast.error(`Ошибка очистки списка: ${err.message}`);
    }
  },

  clearAll: async () => {
    try {
      await window.electron?.clearAll();
      set({ tasks: [] });
      toast.success('Все загрузки очищены');
    } catch (err: any) {
      toast.error(`Ошибка очистки загрузок: ${err.message}`);
    }
  },

  openFile: async (filePath: string) => {
    try {
      const res = await window.electron?.openFile(filePath);
      if (res && typeof res === 'string' && res.length > 0) {
        toast.error(res);
      }
    } catch (err: any) {
      toast.error(`Не удалось открыть файл: ${err.message}`);
    }
  },

  showInFolder: async (filePath: string) => {
    try {
      await window.electron?.showInFolder(filePath);
    } catch (err: any) {
      toast.error(`Не удалось показать в папке: ${err.message}`);
    }
  },

      recordCompletedTasks: (incoming: DownloadTask[]) => {
        const completed = incoming.filter((t) => t.status === 'completed');
        if (completed.length === 0) return;
        set((state) => {
          const next = { ...state.downloadedHistory };
          const now = Date.now();
          for (const t of completed) {
            if (t.packageId) next[t.packageId] = now;
            if (t.url) next[t.url] = now;
          }
          return { downloadedHistory: next };
        });
      },

      isPreviouslyDownloaded: (packageId: string, url: string) => {
        const history = get().downloadedHistory;
        return Boolean((packageId && history[packageId]) || (url && history[url]));
      },

      getStats: () => {
        const tasks = get().tasks;
        const active = tasks.filter((t) => t.status === 'downloading' || t.status === 'processing');
        const queued = tasks.filter((t) => t.status === 'queued');
        const completed = tasks.filter((t) => t.status === 'completed');
        const failed = tasks.filter((t) => t.status === 'error');

        return {
          activeCount: active.length,
          queuedCount: queued.length,
          completedCount: completed.length,
          failedCount: failed.length,
          totalSpeed: active.map((t) => t.downloadSpeed).filter(Boolean).join(', ') || '0 KB/s',
        };
      },
    }),
    {
      name: 'youtuber-download-state',
      storage: createJSONStorage(() => getDebouncedStorage(300)),
      partialize: (state) => ({
        downloadedHistory: state.downloadedHistory,
        tasks: state.tasks.map((t) =>
          t.status === 'downloading' || t.status === 'processing'
            ? { ...t, status: 'paused' as const, downloadSpeed: '0 KB/s' }
            : t
        ),
      }),
    }
  )
);

