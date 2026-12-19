import React from 'react';
import {
  Layers,
  LayoutList,
  LayoutGrid,
  RefreshCw,
  Trash2,
  Download,
  Search,
  X,
  FolderOpen,
} from 'lucide-react';
import { DownloadCategory } from '../../types/grabber';
import { TriState } from '../../store/grabberUtils';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';
import { BatchSelectMenu } from './BatchSelectMenu';
import { cn } from '../../core/utils/cn';

interface GrabberToolbarProps {
  totalItemsCount: number;
  packagesCount: number;
  viewMode: 'table' | 'cards';
  onSetViewMode: (mode: 'table' | 'cards') => void;
  hasExpandedRows: boolean;
  onToggleAllExpand: () => void;
  triStates: Record<DownloadCategory, TriState>;
  onToggleCategoryAcrossAll: (cat: DownloadCategory) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSetVideoQuality: (height: number) => void;
  onSetAudioBitrate: (bitrate: number) => void;
  hasAnyConsumed: boolean;
  onReparseAllConsumed: () => void;
  onClearAll: () => void;
  selectedFilesCount: number;
  selectedFormattedSize: string;
  onDownloadAllSelected: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  customOutputDir: string;
  onPickCustomOutputDir: () => void;
  onResetCustomOutputDir: () => void;
}

/**
 * Action toolbar for the "Захват ссылок" screen.
 * Includes view switcher, tri-state batch format/quality menu, re-parse all,
 * per-download folder override, search filter (for 3+ items), safe clear, and download summary button.
 */
export const GrabberToolbar: React.FC<GrabberToolbarProps> = ({
  totalItemsCount,
  packagesCount,
  viewMode,
  onSetViewMode,
  hasExpandedRows,
  onToggleAllExpand,
  triStates,
  onToggleCategoryAcrossAll,
  onSelectAll,
  onDeselectAll,
  onSetVideoQuality,
  onSetAudioBitrate,
  hasAnyConsumed,
  onReparseAllConsumed,
  onClearAll,
  selectedFilesCount,
  selectedFormattedSize,
  onDownloadAllSelected,
  searchQuery,
  onSearchChange,
  customOutputDir,
  onPickCustomOutputDir,
  onResetCustomOutputDir,
}) => {
  const customFolderName = customOutputDir ? customOutputDir.split('/').pop() || customOutputDir : '';
  const downloadLabel =
    selectedFilesCount > 0
      ? selectedFormattedSize
        ? `Скачать (${selectedFilesCount} • ~${selectedFormattedSize})`
        : `Скачать (${selectedFilesCount})`
      : 'Скачать выбранное';

  return (
    <div className="flex flex-col gap-2.5 px-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left Group: Info badge, View Switcher, Expand Toggle */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="accent" size="md">
            <Layers className="w-4 h-4" />
            {totalItemsCount} {totalItemsCount === 1 ? 'ссылка' : totalItemsCount < 5 ? 'ссылки' : 'ссылок'}
          </Badge>

          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => onSetViewMode('table')}
              className={cn(
                'h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer',
                viewMode === 'table'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              )}
              title="Табличный вид (Toggle list)"
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Таблица</span>
            </button>
            <button
              type="button"
              onClick={() => onSetViewMode('cards')}
              className={cn(
                'h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer',
                viewMode === 'cards'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              )}
              title="Карточный вид"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Карточки</span>
            </button>
          </div>

          {viewMode === 'table' && packagesCount > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={onToggleAllExpand}
              title={hasExpandedRows ? 'Свернуть все строки' : 'Развернуть все строки'}
            >
              {hasExpandedRows ? 'Свернуть все' : 'Развернуть все'}
            </Button>
          )}
        </div>

        {/* Right Group: Tri-State Format & Quality Menu, Re-parse All, Clear, Download */}
        <div className="flex items-center gap-2 flex-wrap">
          <BatchSelectMenu
            triStates={triStates}
            onToggleCategory={onToggleCategoryAcrossAll}
            onSelectAll={onSelectAll}
            onDeselectAll={onDeselectAll}
            onSetVideoQuality={onSetVideoQuality}
            onSetAudioBitrate={onSetAudioBitrate}
          />

          <Button
            size="sm"
            variant="secondary"
            disabled={!hasAnyConsumed}
            onClick={onReparseAllConsumed}
            leftIcon={<RefreshCw className="w-4 h-4 text-emerald-500" />}
            title={
              hasAnyConsumed
                ? 'Спарсить заново все ссылки, из которых уже что-то скачано'
                : 'Доступно после того, как из какой-либо ссылки будет что-то скачано'
            }
          >
            Спарсить заново все
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={onClearAll}
            leftIcon={<Trash2 className="w-4 h-4 text-zinc-400" />}
            title="Очистить весь список (можно отменить)"
          >
            Очистить всё
          </Button>

          <Button
            size="sm"
            variant="primary"
            disabled={selectedFilesCount === 0}
            onClick={onDownloadAllSelected}
            leftIcon={<Download className="w-5 h-5" />}
            className="tabular-nums"
          >
            {downloadLabel}
          </Button>
        </div>
      </div>

      {/* Secondary Row: Per-download Output Folder + Inline Search Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPickCustomOutputDir}
            title={customOutputDir ? `Сохранить в: ${customOutputDir}` : 'Выбрать отдельную папку для этого скачивания'}
            className={cn(
              'h-9 px-3 rounded-xl text-xs font-medium border flex items-center gap-2 transition-colors cursor-pointer',
              customOutputDir
                ? 'bg-blue-500/10 border-blue-500/40 text-blue-600 dark:text-blue-400'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            )}
          >
            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[200px]">
              {customOutputDir ? `Папка: ${customFolderName}` : 'Сохранить в другую папку...'}
            </span>
          </button>
          {customOutputDir && (
            <button
              type="button"
              onClick={onResetCustomOutputDir}
              title="Вернуть папку по умолчанию"
              className="h-9 w-9 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-400 hover:text-red-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {totalItemsCount >= 3 && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Поиск по названию, каналу или ссылке..."
              className="w-full h-9 pl-9 pr-8 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:border-red-500/60 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                title="Очистить поиск"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
