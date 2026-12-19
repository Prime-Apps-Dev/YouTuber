import React, { memo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Trash2,
  Video,
  Music,
  Subtitles,
  FileText,
  Image as ImageIcon,
  Scissors,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { GrabberPackage, DownloadCategory } from '../../types/grabber';
import { DownloadTask } from '../../types/download';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';
import { Checkbox } from '../../shared/ui/Checkbox';
import { PackageItemRow } from './PackageItemRow';
import { buildPackageTasks } from './buildPackageTasks';
import { cn } from '../../core/utils/cn';

interface GrabberTableRowProps {
  pkg: GrabberPackage;
  isExpanded: boolean;
  wasPreviouslyDownloaded?: boolean;
  onToggleExpand: () => void;
  onToggleCategory: (category: DownloadCategory) => void;
  onSetVideoFormat: (formatId: string) => void;
  onSetAudioFormat: (formatId: string) => void;
  onToggleSubtitleLang: (langCode: string) => void;
  onSetTimeRange?: (range?: { start?: string; end?: string }) => void;
  onSelectAll: (select: boolean) => void;
  onRemove: () => void;
  onReparse: () => void;
  onSendToDownloader: (tasks: DownloadTask[], consumedCategories: DownloadCategory[]) => void;
}

export const GrabberTableRow: React.FC<GrabberTableRowProps> = memo(({
  pkg,
  isExpanded,
  wasPreviouslyDownloaded = false,
  onToggleExpand,
  onToggleCategory,
  onSetVideoFormat,
  onSetAudioFormat,
  onToggleSubtitleLang,
  onSetTimeRange,
  onSelectAll,
  onRemove,
  onReparse,
  onSendToDownloader,
}) => {
  const selectedEntries = Object.entries(pkg.selectedCategories).filter(([_, isSel]) => isSel);
  const selectedCount = selectedEntries.length;

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const { tasks, consumedCategories } = buildPackageTasks(pkg);
    if (tasks.length > 0) {
      onSendToDownloader(tasks, consumedCategories);
    }
  };

  const selectedVideo = pkg.streams.video.find((v) => v.formatId === pkg.selectedVideoFormatId);
  const selectedAudio = pkg.streams.audio.find((a) => a.formatId === pkg.selectedAudioFormatId);

  return (
    <div className="flex flex-col border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden shadow-sm transition-all duration-150">
      {/* 64px (h-16) Header Row with 8px padding (p-2) and 48px (h-12) buttons */}
      <div
        onClick={onToggleExpand}
        className={cn(
          'h-16 p-2 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors',
          'hover:bg-zinc-50 dark:hover:bg-zinc-800/50',
          isExpanded && 'bg-zinc-50/70 dark:bg-zinc-850/60 border-b border-zinc-200 dark:border-zinc-800/80'
        )}
      >
        {/* Left: Checkbox + Expand Toggle + Thumbnail + Title */}
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          {/* Checkbox (48px square container with centered 20px tactile checkbox) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-12 h-12 flex items-center justify-center shrink-0 cursor-pointer"
            title={selectedCount > 0 ? 'Снять выбор со всех потоков' : 'Выбрать все потоки'}
          >
            <Checkbox
              size="sm"
              checked={selectedCount > 0}
              onChange={(checked) => onSelectAll(checked)}
            />
          </div>

          {/* 48px Chevron Toggle Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="w-12 h-12 rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
            title={isExpanded ? 'Свернуть опции' : 'Развернуть опции (Toggle list)'}
          >
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-red-500 transition-transform" />
            ) : (
              <ChevronDown className="w-5 h-5 transition-transform" />
            )}
          </button>

          {/* Clickable Mini-Thumbnail (56x40) — opens video on YouTube */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (window.electron?.openExternalUrl) {
                void window.electron.openExternalUrl(pkg.url);
              } else {
                window.open(pkg.url, '_blank', 'noopener,noreferrer');
              }
            }}
            title="Открыть видео на YouTube"
            className="relative w-14 h-10 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700/80 bg-zinc-100 dark:bg-zinc-950 shrink-0 group/thumb cursor-pointer"
          >
            <img
              src={pkg.thumbnailUrl}
              alt={pkg.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/55 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
              <ExternalLink className="w-4 h-4 text-white" />
            </div>
            <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-white text-[9px] font-bold px-1 py-0.2 rounded tabular-nums group-hover/thumb:opacity-0 transition-opacity">
              {pkg.durationFormatted}
            </span>
          </button>

          {/* Title & Channel */}
          <div className="flex flex-col min-w-0 pr-2">
            <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
              {pkg.title}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {pkg.channel}
            </span>
          </div>
        </div>

        {/* Right: Format Badges adjacent to 48px Action Buttons */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2 shrink-0"
        >
          <div className="flex items-center gap-1.5 mr-1 shrink-0">
            {wasPreviouslyDownloaded && (
              <Badge variant="success" size="sm" className="gap-1" title="Это видео уже скачивалось ранее">
                <CheckCircle2 className="w-3 h-3" />
                Уже скачивалось
              </Badge>
            )}
            {selectedCount === 0 ? (
              <Badge variant="outline" size="sm" className="text-zinc-500 dark:text-zinc-400 border-dashed border-zinc-300 dark:border-zinc-700">
                Не выбрано
              </Badge>
            ) : (
              <>
                {pkg.selectedCategories.video && selectedVideo && (
                  <Badge variant="accent" size="sm" className="gap-1">
                    <Video className="w-3 h-3" />
                    {selectedVideo.resolution}
                  </Badge>
                )}

                {pkg.selectedCategories.audio && selectedAudio && (
                  <Badge variant="warning" size="sm" className="gap-1">
                    <Music className="w-3 h-3" />
                    {selectedAudio.codec.toUpperCase()} {selectedAudio.bitrate}k
                  </Badge>
                )}

                {pkg.selectedCategories.subtitles && pkg.selectedSubtitleLanguages.length > 0 && (
                  <Badge variant="purple" size="sm" className="gap-1">
                    <Subtitles className="w-3 h-3" />
                    {pkg.selectedSubtitleLanguages.join(',').toUpperCase()}
                  </Badge>
                )}

                {pkg.selectedCategories.description && (
                  <Badge variant="success" size="sm" className="gap-1">
                    <FileText className="w-3 h-3" />
                    TXT
                  </Badge>
                )}

                {pkg.selectedCategories.thumbnail && (
                  <Badge variant="secondary" size="sm" className="gap-1">
                    <ImageIcon className="w-3 h-3" />
                    JPG
                  </Badge>
                )}

                {pkg.timeRange && (pkg.timeRange.start || pkg.timeRange.end) && (
                  <Badge variant="secondary" size="sm" className="gap-1 text-amber-500">
                    <Scissors className="w-3 h-3" />
                    {pkg.timeRange.start || '00:00'}–{pkg.timeRange.end || 'end'}
                  </Badge>
                )}
              </>
            )}
          </div>

          <Button
            size="sm"
            variant="ghost"
            square
            onClick={onReparse}
            title="Спарсить заново (восстановить все доступные потоки)"
            className="w-12 h-12 rounded-xl text-zinc-400 hover:text-emerald-500"
          >
            <RefreshCw className="w-5 h-5" />
          </Button>

          <Button
            size="sm"
            variant="ghost"
            square
            onClick={onRemove}
            title="Удалить из списка"
            className="w-12 h-12 rounded-xl text-zinc-400 hover:text-red-500"
          >
            <Trash2 className="w-5 h-5" />
          </Button>

          <Button
            size="sm"
            variant={selectedCount > 0 ? 'primary' : 'secondary'}
            disabled={selectedCount === 0}
            onClick={handleDownload}
            leftIcon={<Download className="w-5 h-5" />}
            className="h-12 px-4 rounded-xl font-bold"
          >
            {selectedCount > 0 ? `Скачать (${selectedCount})` : 'Скачать'}
          </Button>
        </div>
      </div>

      {/* Toggle List Accordion Content (Reveals all categories to check and configure) */}
      {isExpanded && (
        <div className="p-4 bg-zinc-50/80 dark:bg-zinc-950/50 animate-in fade-in duration-150">
          <PackageItemRow
            pkg={pkg}
            onToggleCategory={onToggleCategory}
            onSetVideoFormat={onSetVideoFormat}
            onSetAudioFormat={onSetAudioFormat}
            onToggleSubtitleLang={onToggleSubtitleLang}
            onSetTimeRange={onSetTimeRange}
          />
        </div>
      )}
    </div>
  );
});

GrabberTableRow.displayName = 'GrabberTableRow';

