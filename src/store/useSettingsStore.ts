import { create } from 'zustand';
import { AppSettings, defaultSettings } from '../types/settings';
import { DetectedToolsInfo } from '../types/electron';
import { toast } from 'sonner';

interface SettingsStore {
  settings: AppSettings;
  toolsInfo: DetectedToolsInfo | null;
  isLoading: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  pickDownloadDirectory: () => Promise<void>;
  checkTools: () => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: { ...defaultSettings },
  toolsInfo: null,
  isLoading: false,

  loadSettings: async () => {
    try {
      if (window.electron?.getSettings) {
        const loaded = await window.electron.getSettings();
        set({ settings: loaded });
      }
      if (window.electron?.checkTools) {
        const tools = await window.electron.checkTools();
        set({ toolsInfo: tools });
      }
    } catch (err: any) {
      console.error('Failed to load settings:', err);
    }
  },

  updateSettings: async (partial: Partial<AppSettings>) => {
    const updated = { ...get().settings, ...partial };
    set({ settings: updated });

    try {
      if (window.electron?.saveSettings) {
        await window.electron.saveSettings(updated);
        toast.success('Настройки сохранены');
      }
    } catch (err: any) {
      toast.error(`Ошибка сохранения настроек: ${err.message}`);
    }
  },

  pickDownloadDirectory: async () => {
    try {
      if (window.electron?.selectDownloadDirectory) {
        const folder = await window.electron.selectDownloadDirectory();
        if (folder) {
          get().updateSettings({ downloadDirectory: folder });
        }
      }
    } catch (err: any) {
      toast.error(`Ошибка выбора папки: ${err.message}`);
    }
  },

  checkTools: async () => {
    try {
      if (window.electron?.checkTools) {
        const tools = await window.electron.checkTools();
        set({ toolsInfo: tools });
      }
    } catch (err: any) {
      console.error('Failed to check tools:', err);
    }
  },
}));
