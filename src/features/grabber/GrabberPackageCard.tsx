import React, { useState, memo } from 'react';
import { Download, Trash2, ChevronDown, ChevronUp, Eye, User, RefreshCw, Video, Music, Subtitles, FileText, Image as ImageIcon, Scissors, ExternalLink, CheckCircle2 } from 'lucide-react';
import { GrabberPackage, DownloadCategory } from '../../types/grabber';
import { DownloadTask } from '../../types/download';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';
import { Checkbox } from '../../shared/ui/Checkbox';
import { PackageItemRow } from './PackageItemRow';
import { buildPackageTasks } from './buildPackageTasks';

interface GrabberPackageCardProps {
  pkg: GrabberPackage;
  wasPreviouslyDownloaded?: boolean;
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

export const GrabberPackageCard: React.FC<GrabberPackageCardProps> = memo(({
  pkg,
  wasPreviouslyDownloaded = false,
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
  const [isExpanded, setIsExpanded] = useState(true);

  const selectedEntries = Object.entries(pkg.selectedCategories).filter(([_, isSel]) => isSel);
  const selectedCount = selectedEntries.length;
  const selectedVideo = pkg.streams.video.find((v) => v.formatId === pkg.selectedVideoFormatId);
  const selectedAudio = pkg.streams.audio.find((a) => a.formatId === pkg.selectedAudioFormatId);

  const handleDownloadSelected = () => {
    const { tasks, consumedCategories } = buildPackageTasks(pkg);
    if (tasks.length > 0) {
      onSendToDownloader(tasks, consumedCategories);
    }
  };

  return (
    <Card className="p-5 flex flex-col gap-4 shadow-xl border-zinc-200 dark:border-zinc-800/80">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (window.electron?.openExternalUrl) {
                void window.electron.openExternalUrl(pkg.url);
              } else {
                window.open(pkg.url, '_blank', 'noopener,noreferrer');
              }
            }}
            title="Открыть видео на YouTube"
            className="relative shrink-0 w-36 h-20 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700/60 bg-zinc-100 dark:bg-zinc-950 group/thumb cursor-pointer"
          >
            <img
              src={pkg.thumbnailUrl}
              alt={pkg.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/55 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
              <ExternalLink className="w-5 h-5 text-white" />
            </div>
            <span className="absolute bottom-1 right-1 bg-black/85 text-zinc-100 text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums group-hover/thumb:opacity-0 transition-opacity">
              {pkg.durationFormatted}
            </span>
          </button>

          <div className="flex flex-col gap-1 min-w-0">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 line-clamp-1 leading-snug">
              {pkg.title}
            </h3>

            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="flex items-center gap-1 text-zinc-700 dark:text-zinc-300">
                <User className="w-3.5 h-3.5 text-zinc-400" />
                {pkg.channel}
              </span>
              {pkg.viewCount && (
                <span className="flex items-center gap-1 tabular-nums">
                  <Eye className="w-3.5 h-3.5 text-zinc-400" />
                  {pkg.viewCount.toLocaleString('ru-RU')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Quality/Bitrate Badges adjacent to Action Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2 self-end md:self-auto shrink-0">
          <div className="flex items-center gap-1.5 mr-1 flex-wrap justify-end">
            {wasPreviouslyDownloaded && (
              <Badge variant="success" size="sm" className="gap-1" title="Это видео уже скачивалось ранее">
                <CheckCircle2 className="w-3 h-3" />
                Уже скачивалось
              </Badge>
            )}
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
          </div>

          <div title={selectedCount > 0 ? 'Снять выделение со всего видео' : 'Выбрать все файлы видео'}>
            <Checkbox
              size="sm"
              checked={selectedCount > 0}
              onChange={(checked) => onSelectAll(checked)}
            />
          </div>

          <Button
            size="sm"
            variant="ghost"
            square
            onClick={onReparse}
            title="Спарсить заново (восстановить все доступные потоки)"
          >
            <RefreshCw className="w-5 h-5 text-zinc-400 hover:text-emerald-500 transition-colors" />
          </Button>

          <Button
            size="sm"
            variant="ghost"
            square
            onClick={onRemove}
            title="Удалить этот пакет из списка"
          >
            <Trash2 className="w-5 h-5 text-zinc-400 hover:text-red-500 transition-colors" />
          </Button>

          <Button
            size="sm"
            variant={selectedCount > 0 ? 'primary' : 'secondary'}
            disabled={selectedCount === 0}
            onClick={handleDownloadSelected}
            leftIcon={<Download className="w-5 h-5" />}
          >
            {selectedCount > 0 ? `Скачать (${selectedCount})` : 'Скачать'}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            square
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Свернуть список' : 'Развернуть список'}
          >
            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {/* Expanded Categories Table */}
      {isExpanded && (
        <div className="mt-2 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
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
    </Card>
  );
});

GrabberPackageCard.displayName = 'GrabberPackageCard';
