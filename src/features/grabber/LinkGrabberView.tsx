import React, { useState, useMemo } from 'react';
import { Search, Clipboard, Sparkles, Layers, ListPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useGrabberStore } from '../../store/useGrabberStore';
import { computeCategoryTriStates, computeSelectedSummary, isSupportedVideoUrl } from '../../store/grabberUtils';
import { useDownloadStore } from '../../store/useDownloadStore';
import { Input } from '../../shared/ui/Input';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { GrabberPackageCard } from './GrabberPackageCard';
import { GrabberTableView } from './GrabberTableView';
import { GrabberCrawlRow } from './GrabberCrawlRow';
import { GrabberToolbar } from './GrabberToolbar';
import { PlaylistPromptModal } from './PlaylistPromptModal';
import { BulkImportModal } from './BulkImportModal';
import { DownloadTask } from '../../types/download';
import { DownloadCategory } from '../../types/grabber';
import { buildPackageTasks } from './buildPackageTasks';

interface LinkGrabberViewProps {
  onNavigateToDownloads: () => void;
}

export const LinkGrabberView: React.FC<LinkGrabberViewProps> = ({ onNavigateToDownloads }) => {
  const [urlInput, setUrlInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [customOutputDir, setCustomOutputDir] = useState('');
  const [playlistPromptUrl, setPlaylistPromptUrl] = useState<string | null>(null);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [expandedPackageIds, setExpandedPackageIds] = useState<Set<string>>(new Set());

  const {
    packages,
    crawlQueue,
    defaultSelectedCategories,
    enqueueUrl,
    enqueueUrls,
    retryCrawl,
    removeCrawlItem,
    removePackage,
    clearPackages,
    restoreSnapshot,
    reparsePackage,
    reparseAllConsumed,
    toggleCategory,
    setVideoFormat,
    setAudioFormat,
    setVideoQualityAcrossAll,
    setAudioBitrateAcrossAll,
    setTimeRange,
    toggleSubtitleLanguage,
    setAllCategorySelection,
    deselectAllPackages,
    selectAllPackages,
    toggleCategoryAcrossAll,
    consumeCategories,
  } = useGrabberStore();

  const { addTasks, isPreviouslyDownloaded } = useDownloadStore();

  const triStates = useMemo(
    () => computeCategoryTriStates(packages, defaultSelectedCategories),
    [packages, defaultSelectedCategories]
  );
  const selectedSummary = useMemo(() => computeSelectedSummary(packages), [packages]);
  const hasAnyConsumed = useMemo(() => packages.some((p) => p.hasConsumedCategories), [packages]);
  const totalItemsCount = packages.length + crawlQueue.length;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredPackages = useMemo(() => {
    if (!normalizedQuery) return packages;
    return packages.filter(
      (p) =>
        p.title.toLowerCase().includes(normalizedQuery) ||
        p.channel.toLowerCase().includes(normalizedQuery) ||
        p.url.toLowerCase().includes(normalizedQuery)
    );
  }, [packages, normalizedQuery]);

  const filteredCrawlQueue = useMemo(() => {
    if (!normalizedQuery) return crawlQueue;
    return crawlQueue.filter((i) => i.url.toLowerCase().includes(normalizedQuery));
  }, [crawlQueue, normalizedQuery]);

  const handleToggleExpand = (pkgId: string) => {
    setExpandedPackageIds((prev) => {
      const next = new Set(prev);
      if (next.has(pkgId)) next.delete(pkgId);
      else next.add(pkgId);
      return next;
    });
  };

  const handleToggleAllExpand = () => {
    if (expandedPackageIds.size > 0) setExpandedPackageIds(new Set());
    else setExpandedPackageIds(new Set(packages.map((p) => p.id)));
  };

  const handleProcessUrl = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (trimmed.includes('list=')) setPlaylistPromptUrl(trimmed);
    else enqueueUrl(trimmed);
  };

  // Clipboard auto-watch is handled in real time by Electron main process (see App.tsx).
  // Global Cmd+V / Ctrl+V paste anywhere on the screen is also handled when LinkGrabberView mounts.
  React.useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const text = e.clipboardData?.getData('text');
      if (text && (isSupportedVideoUrl(text) || /^https?:\/\/\S+/i.test(text.trim()))) {
        e.preventDefault();
        handleProcessUrl(text);
      }
    };
    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setUrlInput(val);
    if (isSupportedVideoUrl(val)) {
      handleProcessUrl(val);
      setUrlInput('');
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (text && (isSupportedVideoUrl(text) || /^https?:\/\/\S+/i.test(text.trim()))) {
      e.preventDefault();
      handleProcessUrl(text);
      setUrlInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (urlInput.trim()) {
        handleProcessUrl(urlInput.trim());
        setUrlInput('');
      }
    }
  };

  const handleManualSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!urlInput.trim()) return;
    handleProcessUrl(urlInput.trim());
    setUrlInput('');
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        handleProcessUrl(text.trim());
        setUrlInput('');
      }
    } catch { }
  };

  const handleSafeClearAll = () => {
    const prevPackages = [...packages];
    const prevQueue = [...crawlQueue];
    clearPackages();
    setSearchQuery('');
    toast('Список очищен', {
      action: {
        label: 'Отменить',
        onClick: () => restoreSnapshot(prevPackages, prevQueue),
      },
    });
  };

  const handlePickCustomOutputDir = async () => {
    try {
      const picked = await window.electron?.selectDownloadDirectory();
      if (picked) {
        setCustomOutputDir(picked);
        toast.success(`Временная папка сохранения: ${picked.split('/').pop() || picked}`);
      }
    } catch {}
  };

  const handleDownloadAllSelected = () => {
    const allTasks: DownloadTask[] = [];
    for (const pkg of packages) {
      const { tasks, consumedCategories } = buildPackageTasks(pkg, customOutputDir || undefined);
      if (tasks.length > 0) {
        allTasks.push(...tasks);
        consumeCategories(pkg.id, consumedCategories);
      }
    }
    if (allTasks.length > 0) {
      addTasks(allTasks);
      onNavigateToDownloads();
    }
  };

  const handleSendSinglePackage = (tasks: DownloadTask[], consumedCategories: DownloadCategory[]) => {
    if (tasks.length > 0) {
      const packageId = tasks[0].packageId;
      const enriched = tasks.map((t) => ({
        ...t,
        customOutputDir: customOutputDir || t.customOutputDir,
      }));
      addTasks(enriched);
      consumeCategories(packageId, consumedCategories);
      onNavigateToDownloads();
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full pb-12">
      {/* Search & Crawl Input Bar */}
      <Card className="p-4 shadow-xl">
        <form onSubmit={handleManualSubmit} className="flex flex-col md:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <Input
              size="sm"
              value={urlInput}
              onChange={handleInputChange}
              onPaste={handlePaste}
              onKeyDown={handleKeyDown}
              placeholder="Вставьте ссылку (YouTube, Instagram, TikTok, Vimeo, VK, X, Rutube и др.)..."
              leftIcon={<Search className="w-5 h-5" />}
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <Button
              size="sm"
              variant="secondary"
              onClick={handlePasteClipboard}
              leftIcon={<Clipboard className="w-5 h-5 text-zinc-400" />}
            >
              Вставить
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setIsBulkOpen(true)}
              leftIcon={<ListPlus className="w-5 h-5 text-zinc-400" />}
              title="Вставить список ссылок"
            >
              Списком
            </Button>
            <Button size="sm" variant="primary" type="submit" leftIcon={<Sparkles className="w-5 h-5" />}>
              Добавить
            </Button>
          </div>
        </form>
      </Card>

      {/* Action Toolbar */}
      {totalItemsCount > 0 && (
        <GrabberToolbar
          totalItemsCount={totalItemsCount}
          packagesCount={packages.length}
          viewMode={viewMode}
          onSetViewMode={setViewMode}
          hasExpandedRows={expandedPackageIds.size > 0}
          onToggleAllExpand={handleToggleAllExpand}
          triStates={triStates}
          onToggleCategoryAcrossAll={toggleCategoryAcrossAll}
          onSelectAll={selectAllPackages}
          onDeselectAll={deselectAllPackages}
          onSetVideoQuality={(h) => {
            setVideoQualityAcrossAll(h);
            toast.success(h >= 9999 ? 'Для всех выбрано максимальное видео' : `Для всех выбрано видео до ${h}p`);
          }}
          onSetAudioBitrate={(b) => {
            setAudioBitrateAcrossAll(b);
            toast.success(b >= 9999 ? 'Для всех выбран максимальный битрейт аудио' : `Для всех выбрано аудио до ${b} kbps`);
          }}
          hasAnyConsumed={hasAnyConsumed}
          onReparseAllConsumed={reparseAllConsumed}
          onClearAll={handleSafeClearAll}
          selectedFilesCount={selectedSummary.totalFiles}
          selectedFormattedSize={selectedSummary.formattedSize}
          onDownloadAllSelected={handleDownloadAllSelected}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          customOutputDir={customOutputDir}
          onPickCustomOutputDir={handlePickCustomOutputDir}
          onResetCustomOutputDir={() => setCustomOutputDir('')}
        />
      )}

      {/* Unified Package & Inline Crawl List */}
      {totalItemsCount > 0 ? (
        viewMode === 'table' ? (
          <GrabberTableView
            packages={filteredPackages}
            crawlQueue={filteredCrawlQueue}
            expandedPackageIds={expandedPackageIds}
            isPreviouslyDownloaded={isPreviouslyDownloaded}
            onToggleExpand={handleToggleExpand}
            onToggleCategory={toggleCategory}
            onSetVideoFormat={setVideoFormat}
            onSetAudioFormat={setAudioFormat}
            onSetTimeRange={setTimeRange}
            onToggleSubtitleLang={toggleSubtitleLanguage}
            onSelectAll={setAllCategorySelection}
            onRemove={removePackage}
            onReparse={reparsePackage}
            onRetryCrawl={retryCrawl}
            onRemoveCrawl={removeCrawlItem}
            onSendToDownloader={handleSendSinglePackage}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {filteredCrawlQueue.map((item) => (
              <GrabberCrawlRow
                key={item.id}
                item={item}
                mode="cards"
                onRetry={retryCrawl}
                onRemove={removeCrawlItem}
              />
            ))}
            {filteredPackages.map((pkg) => (
              <GrabberPackageCard
                key={pkg.id}
                pkg={pkg}
                wasPreviouslyDownloaded={isPreviouslyDownloaded(pkg.id, pkg.url)}
                onToggleCategory={(cat) => toggleCategory(pkg.id, cat)}
                onSetVideoFormat={(fId) => setVideoFormat(pkg.id, fId)}
                onSetAudioFormat={(fId) => setAudioFormat(pkg.id, fId)}
                onSetTimeRange={(range) => setTimeRange(pkg.id, range)}
                onToggleSubtitleLang={(code) => toggleSubtitleLanguage(pkg.id, code)}
                onSelectAll={(sel) => setAllCategorySelection(pkg.id, sel)}
                onRemove={() => removePackage(pkg.id)}
                onReparse={() => reparsePackage(pkg.id)}
                onSendToDownloader={handleSendSinglePackage}
              />
            ))}
          </div>
        )
      ) : (
        <Card className="p-12 flex flex-col items-center justify-center text-center gap-4 border-dashed border-zinc-300 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-red-500 shadow-inner">
            <Layers className="w-8 h-8" />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-200">Захват ссылок готов к работе</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Вставляйте ссылки на YouTube подряд (Cmd+V в любом месте, перетаскивание или кнопку). Ссылки анализируются параллельно по 3 штуки и сразу готовы к выбору потоков.
            </p>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <Button size="sm" variant="secondary" onClick={handlePasteClipboard} leftIcon={<Clipboard className="w-4 h-4" />}>
              Вставить ссылку из буфера
            </Button>
          </div>
        </Card>
      )}

      <PlaylistPromptModal
        isOpen={Boolean(playlistPromptUrl)}
        url={playlistPromptUrl}
        onClose={() => setPlaylistPromptUrl(null)}
        onSelectSingle={(singleUrl) => enqueueUrl(singleUrl)}
        onSelectPlaylist={(urls, title) => {
          enqueueUrls(urls, true);
          toast.success(`Добавлено ${urls.length} видео из плейлиста «${title}»`);
        }}
      />

      <BulkImportModal
        isOpen={isBulkOpen}
        onClose={() => setIsBulkOpen(false)}
        onImport={(urls) => {
          enqueueUrls(urls, true);
          toast.success(`Добавлено ${urls.length} ссылок в очередь анализа`);
        }}
      />
    </div>
  );
};
