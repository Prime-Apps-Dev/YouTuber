import React, { memo } from 'react';
import {
  Video,
  Music,
  Subtitles,
  FileText,
  Image as ImageIcon,
  Pause,
  Play,
  X,
  FolderOpen,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { DownloadTask } from '../../types/download';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';
import { ProgressBar } from '../../shared/ui/ProgressBar';

interface DownloadItemCardProps {
  task: DownloadTask;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onRetry?: (id: string) => void;
  onCancel: (id: string) => void;
  onOpenFile: (path: string) => void;
  onShowInFolder: (path: string) => void;
}

export const DownloadItemCard: React.FC<DownloadItemCardProps> = memo(({
  task,
  onPause,
  onResume,
  onRetry,
  onCancel,
  onOpenFile,
  onShowInFolder,
}) => {
  const getCategoryIcon = () => {
    switch (task.category) {
      case 'video':
        return <Video className="w-4 h-4 text-red-400" />;
      case 'audio':
        return <Music className="w-4 h-4 text-amber-400" />;
      case 'subtitles':
        return <Subtitles className="w-4 h-4 text-indigo-400" />;
      case 'description':
        return <FileText className="w-4 h-4 text-emerald-400" />;
      case 'thumbnail':
        return <ImageIcon className="w-4 h-4 text-blue-400" />;
    }
  };

  const getStatusBadge = () => {
    switch (task.status) {
      case 'downloading':
        return (
          <Badge variant="accent" size="sm">
            <Loader2 className="w-3 h-3 animate-spin" />
            Загрузка
          </Badge>
        );
      case 'processing':
        return (
          <Badge variant="warning" size="sm">
            <Loader2 className="w-3 h-3 animate-spin" />
            Обработка
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="success" size="sm">
            <CheckCircle2 className="w-3 h-3" />
            Готово
          </Badge>
        );
      case 'paused':
        return (
          <Badge variant="secondary" size="sm">
            <Pause className="w-3 h-3" />
            Пауза
          </Badge>
        );
      case 'queued':
        return (
          <Badge variant="outline" size="sm">
            В очереди
          </Badge>
        );
      case 'error':
        return (
          <Badge variant="danger" size="sm">
            <AlertTriangle className="w-3 h-3" />
            Ошибка
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <Card className="p-4 flex flex-col gap-3 shadow-md border-zinc-200 dark:border-zinc-800/80">
      {/* Top Details & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950">
            <img
              src={task.thumbnailUrl}
              alt={task.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-md bg-zinc-100 dark:bg-zinc-800/80 shrink-0">
                {getCategoryIcon()}
              </span>
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {task.title}
              </h4>
            </div>

            <div className="flex items-center gap-2 mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="truncate">{task.channel}</span>
            </div>
          </div>
        </div>

        {/* Right: Quality/Format Badge adjacent to Action Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Badge
            variant={
              task.category === 'video'
                ? 'accent'
                : task.category === 'audio'
                  ? 'warning'
                  : task.category === 'subtitles'
                    ? 'purple'
                    : task.category === 'description'
                      ? 'success'
                      : 'secondary'
            }
            size="sm"
            className="mr-1 shrink-0"
          >
            {task.categoryLabel}
          </Badge>
          {task.status === 'downloading' && (
            <Button
              size="sm"
              variant="secondary"
              square
              onClick={() => onPause(task.id)}
              title="Приостановить"
            >
              <Pause className="w-5 h-5 text-amber-400" />
            </Button>
          )}

          {task.status === 'paused' && (
            <Button
              size="sm"
              variant="secondary"
              square
              onClick={() => onResume(task.id)}
              title="Возобновить"
            >
              <Play className="w-5 h-5 text-emerald-400" />
            </Button>
          )}

          {task.status === 'error' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => (onRetry ? onRetry(task.id) : onResume(task.id))}
              leftIcon={<RotateCcw className="w-4 h-4 text-amber-400" />}
              title="Повторить загрузку"
            >
              Повторить
            </Button>
          )}

          {task.status === 'completed' && (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onOpenFile(task.destinationPath)}
                leftIcon={<ExternalLink className="w-4 h-4" />}
                title="Открыть файл"
              >
                Открыть
              </Button>

              <Button
                size="sm"
                variant="ghost"
                square
                onClick={() => onShowInFolder(task.destinationPath)}
                title="Показать в Finder/папке"
              >
                <FolderOpen className="w-5 h-5 text-zinc-500 dark:text-zinc-300" />
              </Button>
            </>
          )}

          <Button
            size="sm"
            variant="ghost"
            square
            onClick={() => onCancel(task.id)}
            title="Удалить из списка"
          >
            <X className="w-5 h-5 text-zinc-400 hover:text-red-400" />
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <ProgressBar
        progress={task.progressPercent}
        status={task.status === 'cancelled' ? 'error' : task.status}
        showPercent
      />

      {/* Stats Bottom Row */}
      <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
        <div className="flex items-center gap-3">
          {getStatusBadge()}

          {task.errorMessage ? (
            <button
              type="button"
              onClick={() => {
                if (task.errorMessage) {
                  void navigator.clipboard?.writeText(task.errorMessage);
                  toast.info('Текст ошибки скопирован в буфер обмена');
                }
              }}
              title={`${task.errorMessage} (нажмите, чтобы скопировать)`}
              className="text-red-500 dark:text-red-400 hover:underline font-medium truncate max-w-md text-left cursor-pointer"
            >
              {task.errorMessage}
            </button>
          ) : (
            <span className="tabular-nums">
              {task.downloadedFormatted} / {task.totalFormatted}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 tabular-nums">
          {task.status === 'downloading' && (
            <>
              <span className="text-zinc-200 font-semibold">{task.downloadSpeed}</span>
              <span>ETA: {task.eta}</span>
            </>
          )}
          {task.status === 'completed' && (
            <span className="text-emerald-400/90 font-medium">Загружено на 100%</span>
          )}
        </div>
      </div>
    </Card>
  );
});

DownloadItemCard.displayName = 'DownloadItemCard';
