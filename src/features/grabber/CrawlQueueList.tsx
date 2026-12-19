import React, { memo } from 'react';
import { Clock, Loader2, AlertTriangle, RotateCcw, X } from 'lucide-react';
import { CrawlQueueItem } from '../../store/useGrabberStore';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';

interface CrawlQueueListProps {
  queue: CrawlQueueItem[];
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export const CrawlQueueList: React.FC<CrawlQueueListProps> = memo(({
  queue,
  onRetry,
  onRemove,
  onClear,
}) => {
  if (queue.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800/80 flex flex-col gap-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-bold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-red-500" />
          Очередь анализа ссылок ({queue.length})
        </span>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-zinc-500 hover:text-red-500 transition-colors cursor-pointer"
        >
          Очистить очередь
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {queue.map((item) => (
          <div
            key={item.id}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800/70 hover:border-zinc-300 dark:hover:border-zinc-700/80 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {item.status === 'crawling' && (
                <Loader2 className="w-4 h-4 text-amber-500 animate-spin shrink-0" />
              )}
              {item.status === 'pending' && (
                <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
              )}
              {item.status === 'error' && (
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              )}

              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-lg font-sans">
                {item.url}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              {item.status === 'crawling' && (
                <Badge variant="warning" size="sm">
                  Анализ через yt-dlp...
                </Badge>
              )}
              {item.status === 'pending' && (
                <Badge variant="secondary" size="sm">
                  Ожидает очереди
                </Badge>
              )}
              {item.status === 'error' && (
                <>
                  <Badge variant="danger" size="sm" className="max-w-xs truncate" title={item.errorMessage}>
                    Ошибка
                  </Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    square
                    onClick={() => onRetry(item.id)}
                    title="Повторить анализ"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-500" />
                  </Button>
                </>
              )}

              <Button
                size="sm"
                variant="ghost"
                square
                onClick={() => onRemove(item.id)}
                title="Удалить из очереди"
              >
                <X className="w-4 h-4 text-zinc-400 hover:text-red-500" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

CrawlQueueList.displayName = 'CrawlQueueList';

