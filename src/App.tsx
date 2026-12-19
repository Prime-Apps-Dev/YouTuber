import React, { useState, useEffect, useRef } from 'react';
import { Layers, Download, Settings, Youtube, ShieldCheck, AlertCircle } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { LinkGrabberView } from './features/grabber/LinkGrabberView';
import { DownloaderView } from './features/downloads/DownloaderView';
import { SettingsView } from './features/settings/SettingsView';
import { SetupWizardModal } from './features/onboarding/SetupWizardModal';
import { ToolUpdateNotification } from './features/updater/ToolUpdateNotification';
import { useGrabberStore } from './store/useGrabberStore';
import { useDownloadStore } from './store/useDownloadStore';
import { useSettingsStore } from './store/useSettingsStore';
import { extractSupportedUrls } from './store/grabberUtils';
import { Badge } from './shared/ui/Badge';
import { cn } from './core/utils/cn';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'grabber' | 'downloads' | 'settings'>('grabber');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounterRef = useRef(0);
  const hasAutoOpenedRef = useRef(false);

  const { packages, crawlQueue, enqueueUrl, enqueueUrls } = useGrabberStore();
  const { initListeners, tasks, getStats } = useDownloadStore();
  const { loadSettings, toolsInfo, settings, updateSettings } = useSettingsStore();

  const currentTheme = settings.theme || 'dark';

  useEffect(() => {
    initListeners();
    loadSettings();
  }, [initListeners, loadSettings]);

  // Real-time background clipboard auto-grab (works on any tab & even while app is unfocused)
  useEffect(() => {
    if (!window.electron?.onClipboardUrlDetected) return;
    const unsubscribe = window.electron.onClipboardUrlDetected((urls) => {
      if (urls && urls.length > 0) {
        enqueueUrls(urls, true);
        toast.info(
          urls.length === 1
            ? 'Ссылка из буфера обмена добавлена в «Захват ссылок»'
            : `Из буфера обмена добавлено ссылок: ${urls.length}`
        );
      }
    });
    return () => {
      unsubscribe();
    };
  }, [enqueueUrls]);

  // Keyboard shortcuts: Cmd/Ctrl + 1/2/3 to switch tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      if (e.key === '1') {
        e.preventDefault();
        setActiveTab('grabber');
      } else if (e.key === '2') {
        e.preventDefault();
        setActiveTab('downloads');
      } else if (e.key === '3') {
        e.preventDefault();
        setActiveTab('settings');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      currentTheme === 'dark' ||
      (currentTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [currentTheme]);

  useEffect(() => {
    if (toolsInfo && !hasAutoOpenedRef.current) {
      if (!toolsInfo.isYtdlpAvailable || !toolsInfo.isFfmpegAvailable) {
        setIsWizardOpen(true);
      }
      hasAutoOpenedRef.current = true;
    }
  }, [toolsInfo]);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      setIsDraggingOver(false);
      dragCounterRef.current = 0;
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    dragCounterRef.current = 0;

    const text = e.dataTransfer.getData('text/plain') || e.dataTransfer.getData('text/uri-list');
    if (text) {
      const urls = extractSupportedUrls(text);
      if (urls.length > 0) {
        enqueueUrl(text);
        setActiveTab('grabber');
        toast.success(`Захвачено ссылок через перетаскивание: ${urls.length}`);
      } else {
        toast.error('В перетащенном тексте не найдены поддерживаемые ссылки на видео');
      }
    }
  };

  const stats = getStats();
  const activeDownloadsCount = stats.activeCount + stats.queuedCount;

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans select-none relative transition-colors duration-150"
    >
      {/* Drag & Drop Visual Dropzone Overlay */}
      {isDraggingOver && (
        <div className="absolute inset-0 z-50 pointer-events-none bg-zinc-950/85 backdrop-blur-md flex flex-col items-center justify-center border-4 border-dashed border-red-500/80 rounded-2xl m-3 transition-all animate-in fade-in duration-150">
          <div className="w-20 h-20 rounded-2xl bg-red-600/20 text-red-500 border border-red-500/40 flex items-center justify-center mb-4 shadow-2xl shadow-red-500/20">
            <Download className="w-10 h-10 animate-bounce" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">
            Отпустите ссылки для захвата
          </h2>
          <p className="text-sm text-zinc-400 font-medium">
            Ссылки на видео или плейлисты будут автоматически проанализированы в разделе «Захват ссылок»
          </p>
        </div>
      )}

      {/* Toast notifications */}
      <Toaster
        theme={currentTheme === 'light' ? 'light' : 'dark'}
        position="bottom-right"
      />

      {/* Top Application Header */}
      <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md sticky top-0 z-50 flex items-center justify-between px-6 pl-24 drag-region transition-colors duration-150">
        {/* App Title & Branding */}
        <div className="flex items-center gap-3 no-drag">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center text-white shadow-lg shadow-red-950/40">
            <Youtube className="w-6 h-6 fill-current" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-zinc-900 dark:text-zinc-100">YouTuber</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                PRO
              </span>
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">Умный загрузчик YouTube</span>
          </div>
        </div>

        {/* Tab Navigation (All tab items >= 48px height) */}
        <nav className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl no-drag">
          <button
            type="button"
            onClick={() => setActiveTab('grabber')}
            className={cn(
              'h-12 px-5 rounded-xl font-semibold text-sm flex items-center gap-2.5 transition-all duration-150 cursor-pointer',
              activeTab === 'grabber'
                ? 'bg-white dark:bg-zinc-800/90 text-zinc-900 dark:text-white shadow-sm border border-zinc-300 dark:border-zinc-700/60'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/30'
            )}
          >
            <Layers className={cn('w-4 h-4', activeTab === 'grabber' ? 'text-red-500' : 'text-zinc-400')} />
            <span>Захват ссылок</span>
            {packages.length + crawlQueue.length > 0 && (
              <span className="ml-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white tabular-nums">
                {packages.length + crawlQueue.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('downloads')}
            className={cn(
              'h-12 px-5 rounded-xl font-semibold text-sm flex items-center gap-2.5 transition-all duration-150 cursor-pointer',
              activeTab === 'downloads'
                ? 'bg-white dark:bg-zinc-800/90 text-zinc-900 dark:text-white shadow-sm border border-zinc-300 dark:border-zinc-700/60'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/30'
            )}
          >
            <Download className={cn('w-4 h-4', activeTab === 'downloads' ? 'text-red-500' : 'text-zinc-400')} />
            <span>Загрузки</span>
            {activeDownloadsCount > 0 && (
              <span className="ml-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-zinc-950 tabular-nums animate-pulse">
                {activeDownloadsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={cn(
              'h-12 px-5 rounded-xl font-semibold text-sm flex items-center gap-2.5 transition-all duration-150 cursor-pointer',
              activeTab === 'settings'
                ? 'bg-white dark:bg-zinc-800/90 text-zinc-900 dark:text-white shadow-sm border border-zinc-300 dark:border-zinc-700/60'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/30'
            )}
          >
            <Settings className={cn('w-4 h-4', activeTab === 'settings' ? 'text-red-500' : 'text-zinc-400')} />
            <span>Настройки</span>
          </button>
        </nav>

        {/* Right Status Pill */}
        <div className="flex items-center gap-2 no-drag">
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            className="cursor-pointer transition-transform hover:scale-105"
            title="Нажмите для проверки компонентов"
          >
            {toolsInfo?.isYtdlpAvailable && toolsInfo?.isFfmpegAvailable ? (
              <Badge variant="success" size="md">
                <ShieldCheck className="w-4 h-4" />
                Движок готов
              </Badge>
            ) : (
              <Badge variant="danger" size="md" className="animate-pulse">
                <AlertCircle className="w-4 h-4" />
                Настроить компоненты
              </Badge>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 overflow-y-auto">
        {activeTab === 'grabber' && (
          <LinkGrabberView onNavigateToDownloads={() => setActiveTab('downloads')} />
        )}
        {activeTab === 'downloads' && (
          <DownloaderView onNavigateToGrabber={() => setActiveTab('grabber')} />
        )}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      {/* First-Launch / On-Demand Setup Wizard Modal */}
      <SetupWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
      />

      {/* Floating 1-Click Update Notification for yt-dlp */}
      <ToolUpdateNotification />
    </div>
  );
};
