import React, { useState } from 'react';
import {
  Download,
  Trash2,
  FolderOpen,
  Zap,
  Clock,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Pause,
  Play,
} from 'lucide-react';
import { useDownloadStore } from '../../store/useDownloadStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { parseSpeedToBytesPerSec, formatTotalSpeed } from '../../../electron/services/ytdlp-strategies';
import { DownloadItemCard } from './DownloadItemCard';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';

interface DownloaderViewProps {
  onNavigateToGrabber: () => void;
}

export const DownloaderView: React.FC<DownloaderViewProps> = ({ onNavigateToGrabber }) => {
  const {
    tasks,
    pauseTask,
    resumeTask,
    pauseAll,
    resumeAll,
    retryTask,
    retryAllFailed,
    cancelTask,
    clearCompleted,
    clearAll,
    openFile,
    showInFolder,
    getStats,
  } = useDownloadStore();

  const { settings } = useSettingsStore();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'error'>('all');

  const stats = getStats();
  const pausedCount = tasks.filter((t) => t.status === 'paused').length;
  const totalSpeedBytes = tasks
    .filter((t) => t.status === 'downloading')
    .reduce((acc, t) => acc + parseSpeedToBytesPerSec(t.downloadSpeed), 0);
  const totalSpeedFormatted = formatTotalSpeed(totalSpeedBytes);

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') {
      return t.status === 'downloading' || t.status === 'processing' || t.status === 'queued';
    }
    if (filter === 'completed') {
      return t.status === 'completed';
    }
    if (filter === 'error') {
      return t.status === 'error';
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full pb-12">
      {/* Top Aggregate Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-red-600/15 border border-red-500/20 text-red-500">
            <Zap className="w-5 h-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Активные потоки</span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {stats.activeCount}
              </span>
              {totalSpeedFormatted && (
                <span className="text-xs font-bold text-red-500 tabular-nums truncate">
                  {totalSpeedFormatted}
                </span>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-600/15 border border-amber-500/20 text-amber-500">
            <Clock className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">В очереди</span>
            <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {stats.queuedCount}
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-600/15 border border-emerald-500/20 text-emerald-500">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Завершено</span>
            <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {stats.completedCount}
            </span>
          </div>
        </Card>

        <Card
          interactive={Boolean(settings.downloadDirectory)}
          onClick={() => {
            if (settings.downloadDirectory) openFile(settings.downloadDirectory);
          }}
          title="Открыть папку загрузок в Finder"
          className="p-4 flex items-center gap-3"
        >
          <div className="p-2.5 rounded-xl bg-blue-600/15 border border-blue-500/20 text-blue-500">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Папка загрузок</span>
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate" title={settings.downloadDirectory}>
              {settings.downloadDirectory.split('/').pop() || 'Downloads'}
            </span>
          </div>
        </Card>
      </div>

      {/* Filter and Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 rounded-xl flex-wrap">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`h-10 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              filter === 'all'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm border border-zinc-200 dark:border-zinc-700'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            Все ({tasks.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`h-10 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              filter === 'active'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm border border-zinc-200 dark:border-zinc-700'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            Активные ({stats.activeCount + stats.queuedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('completed')}
            className={`h-10 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              filter === 'completed'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm border border-zinc-200 dark:border-zinc-700'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            Завершённые ({stats.completedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('error')}
            className={`h-10 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              filter === 'error'
                ? 'bg-white dark:bg-zinc-800 text-red-600 dark:text-red-400 shadow-sm border border-zinc-200 dark:border-zinc-700'
                : stats.failedCount > 0
                  ? 'text-red-500 hover:text-red-600 dark:hover:text-red-400'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            Ошибки ({stats.failedCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stats.activeCount + stats.queuedCount > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={pauseAll}
              leftIcon={<Pause className="w-4 h-4 text-amber-500" />}
            >
              Пауза все
            </Button>
          )}

          {pausedCount > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={resumeAll}
              leftIcon={<Play className="w-4 h-4 text-emerald-500" />}
            >
              Возобновить все ({pausedCount})
            </Button>
          )}

          {stats.failedCount > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={retryAllFailed}
              leftIcon={<RotateCcw className="w-4 h-4 text-amber-400" />}
              className="cursor-pointer"
            >
              Повторить сбои ({stats.failedCount})
            </Button>
          )}

          {stats.completedCount > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={clearCompleted}
              leftIcon={<Trash2 className="w-4 h-4 text-zinc-400" />}
            >
              Очистить завершённые
            </Button>
          )}

          {tasks.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={clearAll}
              leftIcon={<Trash2 className="w-4 h-4 text-red-400" />}
              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
            >
              Очистить всё
            </Button>
          )}

          {settings.downloadDirectory && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => showInFolder(settings.downloadDirectory)}
              leftIcon={<FolderOpen className="w-4 h-4" />}
            >
              Открыть папку загрузок
            </Button>
          )}
        </div>
      </div>

      {/* Task Cards List */}
      {filteredTasks.length > 0 ? (
        <div className="flex flex-col gap-3">
          {filteredTasks.map((task) => (
            <DownloadItemCard
              key={task.id}
              task={task}
              onPause={pauseTask}
              onResume={resumeTask}
              onRetry={retryTask}
              onCancel={cancelTask}
              onOpenFile={openFile}
              onShowInFolder={showInFolder}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <Card className="p-12 flex flex-col items-center justify-center text-center gap-4 border-dashed border-zinc-300 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-500 shadow-inner">
            <Download className="w-8 h-8" />
          </div>

          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-200">
              Нет активных загрузок
            </h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Все скачанные файлы переходят сюда из вкладки «Захват ссылок». Выберите нужные дорожки и нажмите «Скачать».
            </p>
          </div>

          <div className="mt-2">
            <Button
              size="sm"
              variant="primary"
              onClick={onNavigateToGrabber}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Перейти в Захват ссылок
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
