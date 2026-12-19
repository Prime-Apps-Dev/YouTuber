import React, { memo } from 'react';
import { Video, Music, FileText, Image as ImageIcon, Subtitles, Check } from 'lucide-react';
import { GrabberPackage, DownloadCategory } from '../../types/grabber';
import { Checkbox } from '../../shared/ui/Checkbox';
import { Badge } from '../../shared/ui/Badge';
import { Select } from '../../shared/ui/Select';
import { TimeRangeInput } from './TimeRangeInput';
import { cn } from '../../core/utils/cn';

interface PackageItemRowProps {
  pkg: GrabberPackage;
  onToggleCategory: (category: DownloadCategory) => void;
  onSetVideoFormat: (formatId: string) => void;
  onSetAudioFormat: (formatId: string) => void;
  onToggleSubtitleLang: (langCode: string) => void;
  onSetTimeRange?: (range?: { start?: string; end?: string }) => void;
}

export const PackageItemRow: React.FC<PackageItemRowProps> = memo(({
  pkg,
  onToggleCategory,
  onSetVideoFormat,
  onSetAudioFormat,
  onToggleSubtitleLang,
  onSetTimeRange,
}) => {
  const { availableCategories, selectedCategories, streams } = pkg;

  return (
    <div className="flex flex-col gap-2.5 divide-y divide-zinc-200 dark:divide-zinc-800/60">
      {/* 1. ВИДЕО (Всегда со звуком!) */}
      {availableCategories.video && streams.video.length > 0 && (
        <div className="pt-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-xl hover:bg-zinc-100/80 dark:hover:bg-zinc-800/30 transition-colors">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={selectedCategories.video}
              onChange={() => onToggleCategory('video')}
              label={
                <div className="flex items-center gap-2">
                  <Video className="w-5 h-5 text-red-500 dark:text-red-400" />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">Видео (со звуком)</span>
                  <Badge variant="accent" size="sm">Аудио включено</Badge>
                </div>
              }
            />
          </div>

          <div className="flex items-center gap-3 pl-15 md:pl-0">
            <div className="w-56">
              <Select
                size="sm"
                value={pkg.selectedVideoFormatId}
                onChange={(e) => onSetVideoFormat(e.target.value)}
                options={streams.video.map((v) => ({
                  value: v.formatId,
                  label: v.resolution,
                  description: v.filesizeFormatted,
                }))}
              />
            </div>
            <Badge variant="secondary" size="md">MP4</Badge>
          </div>
        </div>
      )}

      {/* 2. АУДИО (С явным кодеком и битрейтом) */}
      {availableCategories.audio && streams.audio.length > 0 && (
        <div className="pt-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-xl hover:bg-zinc-100/80 dark:hover:bg-zinc-800/30 transition-colors">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={selectedCategories.audio}
              onChange={() => onToggleCategory('audio')}
              label={
                <div className="flex items-center gap-2">
                  <Music className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">Аудиодорожка</span>
                  <Badge variant="warning" size="sm">Кодек & Битрейт</Badge>
                </div>
              }
            />
          </div>

          <div className="flex items-center gap-3 pl-15 md:pl-0">
            <div className="w-64">
              <Select
                size="sm"
                value={pkg.selectedAudioFormatId}
                onChange={(e) => onSetAudioFormat(e.target.value)}
                options={streams.audio.map((a) => ({
                  value: a.formatId,
                  label: `${a.codec.toUpperCase()} • ${a.bitrateFormatted}${a.language ? ` • ${a.language.toUpperCase()}` : ''}`,
                  description: a.filesizeFormatted,
                }))}
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. СУБТИТРЫ */}
      {availableCategories.subtitles && streams.subtitles.length > 0 && (
        <div className="pt-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-xl hover:bg-zinc-100/80 dark:hover:bg-zinc-800/30 transition-colors">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={selectedCategories.subtitles}
              onChange={() => onToggleCategory('subtitles')}
              label={
                <div className="flex items-center gap-2">
                  <Subtitles className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">Субтитры</span>
                  <Badge variant="purple" size="sm">SRT</Badge>
                </div>
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pl-15 md:pl-0">
            {streams.subtitles.slice(0, 6).map((sub) => {
              const isSelected = pkg.selectedSubtitleLanguages.includes(sub.languageCode);
              return (
                <button
                  key={sub.languageCode}
                  type="button"
                  onClick={() => onToggleSubtitleLang(sub.languageCode)}
                  className={cn(
                    'h-9 px-3 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer',
                    isSelected
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-700 dark:text-indigo-200'
                      : 'bg-zinc-100 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700/60 text-zinc-700 dark:text-zinc-400 hover:border-zinc-400'
                  )}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  {sub.languageName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. ОПИСАНИЕ И МЕТАДАННЫЕ */}
      {availableCategories.description && streams.description && (
        <div className="pt-2.5 flex items-center justify-between gap-3 p-3 rounded-xl hover:bg-zinc-100/80 dark:hover:bg-zinc-800/30 transition-colors">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={selectedCategories.description}
              onChange={() => onToggleCategory('description')}
              label={
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">Описание & Таймкоды</span>
                  <Badge variant="success" size="sm">TXT</Badge>
                </div>
              }
            />
          </div>

          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {streams.description.charCount} символов • {streams.description.chaptersCount} глав
          </span>
        </div>
      )}

      {/* 5. ОБЛОЖКА */}
      {availableCategories.thumbnail && streams.thumbnail && (
        <div className="pt-2.5 flex items-center justify-between gap-3 p-3 rounded-xl hover:bg-zinc-100/80 dark:hover:bg-zinc-800/30 transition-colors">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={selectedCategories.thumbnail}
              onChange={() => onToggleCategory('thumbnail')}
              label={
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">Обложка видео</span>
                  <Badge variant="secondary" size="sm">JPG</Badge>
                </div>
              }
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {streams.thumbnail.resolution}
            </span>
            <img
              src={streams.thumbnail.url}
              alt="Thumbnail preview"
              className="w-14 h-9 object-cover rounded-md border border-zinc-200 dark:border-zinc-700/80 bg-zinc-100 dark:bg-zinc-950"
            />
          </div>
        </div>
      )}

      {/* 6. ОБРЕЗКА ВРЕМЕННОГО ОТРЕЗКА */}
      {onSetTimeRange && (
        <TimeRangeInput
          initialStart={pkg.timeRange?.start}
          initialEnd={pkg.timeRange?.end}
          durationFormatted={pkg.durationFormatted}
          onSave={onSetTimeRange}
        />
      )}
    </div>
  );
});

PackageItemRow.displayName = 'PackageItemRow';
