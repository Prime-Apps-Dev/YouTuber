import React, { memo } from 'react';
import { Loader2, Clock, AlertTriangle, RotateCcw, X, ChevronDown } from 'lucide-react';
import { CrawlQueueItem } from '../../store/useGrabberStore';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';
import { cn } from '../../core/utils/cn';

interface GrabberCrawlRowProps {
  item: CrawlQueueItem;
  mode: 'table' | 'cards';
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}

/**
 * Unified inline loading/error placeholder rendered directly in the packages list
 * (as a 64px table row or full card depending on active viewMode).
 */
export const GrabberCrawlRow: React.FC<GrabberCrawlRowProps> = memo(({
  item,
  mode,
  onRetry,
  onRemove,
}) => {
  const isCrawling = item.status === 'crawling';
  const isError = item.status === 'error';

  const statusBadge = isCrawling ? (
    <Badge variant="warning" size="sm" className="gap-1">
      <Loader2 className="w-3 h-3 animate-spin" />
      Анализ...
    </Badge>
  ) : isError ? (
    <Badge variant="danger" size="sm" className="gap-1 max-w-[200px] truncate" title={item.errorMessage}>
      <AlertTriangle className="w-3 h-3 shrink-0" />
      Ошибка
    </Badge>
  ) : (
    <Badge variant="secondary" size="sm" className="gap-1">
      <Clock className="w-3 h-3" />
      В очереди
    </Badge>
  );

  const actions = (
    <div className="flex items-center gap-2 shrink-0">
      {statusBadge}
      {isError && (
        <Button
          size="sm"
          variant="secondary"
          square
          onClick={() => onRetry(item.id)}
          title="Повторить анализ"
          className="w-12 h-12 rounded-xl"
        >
          <RotateCcw className="w-5 h-5 text-amber-500" />
        </Button>
      )}
      <Button
        size="sm"
        variant="ghost"
        square
        onClick={() => onRemove(item.id)}
        title="Удалить из очереди"
        className="w-12 h-12 rounded-xl text-zinc-400 hover:text-red-500"
      >
        <X className="w-5 h-5" />
      </Button>
    </div>
  );

  if (mode === 'cards') {
    return (
      <Card
        className={cn(
          'p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md border-zinc-200 dark:border-zinc-800/80',
          isError && 'border-red-500/40'
        )}
      >
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div className="w-36 h-20 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/60 flex items-center justify-center shrink-0">
            {isCrawling ? (
              <Loader2 className="w-6 h-6 text-red-500 animate-spin" />
            ) : isError ? (
              <AlertTriangle className="w-6 h-6 text-red-500" />
            ) : (
              <Clock className="w-6 h-6 text-zinc-400 animate-pulse" />
            )}
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 truncate">
              {item.url}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {isError
                ? item.errorMessage || 'Не удалось получить данные видео'
                : isCrawling
                  ? 'Получение метаданных, потоков видео, аудио и субтитров...'
                  : 'Ожидает своей очереди на анализ...'}
            </span>
          </div>
        </div>
        {actions}
      </Card>
    );
  }

  return (
    <div
      className={cn(
        'h-16 p-2 flex items-center justify-between gap-3 border rounded-2xl bg-white dark:bg-zinc-900 shadow-sm transition-colors',
        isError
          ? 'border-red-500/40'
          : 'border-zinc-200 dark:border-zinc-800/80'
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {/* Aligned placeholder for checkbox + chevron */}
        <div className="w-12 h-12 flex items-center justify-center shrink-0">
          <div className="w-5 h-5 rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 opacity-50" />
        </div>
        <div className="w-12 h-12 flex items-center justify-center shrink-0 text-zinc-300 dark:text-zinc-700">
          <ChevronDown className="w-5 h-5" />
        </div>

        {/* Loading Thumbnail Placeholder (56x40) */}
        <div className="w-14 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700/80 flex items-center justify-center shrink-0">
          {isCrawling ? (
            <Loader2 className="w-4 h-4 text-red-500 animate-spin" />
          ) : isError ? (
            <AlertTriangle className="w-4 h-4 text-red-500" />
          ) : (
            <Clock className="w-4 h-4 text-zinc-400" />
          )}
        </div>

        {/* URL & Live Status */}
        <div className="flex flex-col min-w-0 pr-2">
          <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 truncate">
            {item.url}
          </span>
          <span
            className={cn(
              'text-xs truncate',
              isError ? 'text-red-500 dark:text-red-400' : 'text-zinc-500 dark:text-zinc-400'
            )}
          >
            {isError
              ? item.errorMessage || 'Ошибка анализа ссылки'
              : isCrawling
                ? 'Загрузка информации о видео...'
                : 'Ожидает обработки...'}
          </span>
        </div>
      </div>

      {actions}
    </div>
  );
});

GrabberCrawlRow.displayName = 'GrabberCrawlRow';
