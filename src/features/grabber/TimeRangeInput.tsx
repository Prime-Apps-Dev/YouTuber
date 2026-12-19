import React, { useState } from 'react';
import { Scissors, RotateCcw, Clock, AlertCircle } from 'lucide-react';
import { Input } from '../../shared/ui/Input';
import { Button } from '../../shared/ui/Button';
import { validateTimeRange } from '../../../electron/services/ytdlp-strategies';

interface TimeRangeInputProps {
  initialStart?: string;
  initialEnd?: string;
  durationFormatted?: string;
  onSave: (range?: { start?: string; end?: string }) => void;
}

export const TimeRangeInput: React.FC<TimeRangeInputProps> = ({
  initialStart = '',
  initialEnd = '',
  durationFormatted,
  onSave,
}) => {
  const [isOpen, setIsOpen] = useState(Boolean(initialStart || initialEnd));
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);

  const hasRange = Boolean(start.trim() || end.trim());
  const validationError = validateTimeRange(start, end);

  const handleApply = (newStart: string, newEnd: string) => {
    const err = validateTimeRange(newStart, newEnd);
    if (err) return;
    const s = newStart.trim();
    const e = newEnd.trim();
    if (!s && !e) {
      onSave(undefined);
    } else {
      onSave({ start: s || undefined, end: e || undefined });
    }
  };

  const handleReset = () => {
    setStart('');
    setEnd('');
    onSave(undefined);
    setIsOpen(false);
  };

  if (!isOpen) {
    return (
      <div className="pt-2">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="h-10 px-3 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 border border-dashed border-zinc-300 dark:border-zinc-700/80 flex items-center gap-2 transition-all cursor-pointer"
        >
          <Scissors className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          <span>Обрезать отрезок видео / аудио</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pt-2 flex flex-col gap-2.5 p-3 rounded-xl bg-zinc-100/80 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800/80 animate-in fade-in duration-150">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
          <Scissors className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          <span>Обрезка отрезка (Таймкод)</span>
          {durationFormatted && (
            <span className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-zinc-400" />
              Всего: {durationFormatted}
            </span>
          )}
        </div>

        {hasRange && (
          <Button
            size="sm"
            variant="ghost"
            onClick={handleReset}
            className="h-8 text-xs text-zinc-400 hover:text-red-400"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Сбросить
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
        <Input
          size="sm"
          placeholder="00:00:00"
          value={start}
          onChange={(e) => {
            setStart(e.target.value);
            handleApply(e.target.value, end);
          }}
          label="Время начала (hh:mm:ss)"
        />

        <Input
          size="sm"
          placeholder="00:05:00"
          value={end}
          onChange={(e) => {
            setEnd(e.target.value);
            handleApply(start, e.target.value);
          }}
          label="Время конца (hh:mm:ss)"
        />
      </div>
      <p className="text-[11px] text-zinc-500">
        Укажите временные рамки. Если начало не указано, начнется с 00:00:00. Если конец не указан — скачается до конца ролика.
      </p>
      {validationError && (
        <div className="flex items-center gap-1.5 text-xs text-red-500 dark:text-red-400 font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
};

