import React from 'react';
import { cn } from '@/core/utils/cn';

export interface ProgressBarProps {
  progress: number; // 0 to 100
  status?: 'downloading' | 'processing' | 'completed' | 'paused' | 'error' | 'queued';
  className?: string;
  showPercent?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  status = 'downloading',
  className,
  showPercent = false,
}) => {
  const clampedProgress = Math.min(100, Math.max(0, progress));

  const statusColors = {
    downloading: 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500',
    processing: 'bg-gradient-to-r from-purple-600 to-indigo-500 animate-pulse',
    completed: 'bg-emerald-500',
    paused: 'bg-amber-500',
    error: 'bg-rose-600',
    queued: 'bg-zinc-600',
  };

  return (
    <div className={cn('w-full flex items-center gap-3', className)}>
      <div className="w-full h-2.5 bg-zinc-800/90 rounded-full overflow-hidden p-0.5 border border-zinc-700/40">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300 ease-out shadow-sm',
            statusColors[status]
          )}
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
      {showPercent && (
        <span className="text-xs font-semibold tabular-nums text-zinc-300 shrink-0 w-12 text-right">
          {clampedProgress.toFixed(1)}%
        </span>
      )}
    </div>
  );
};
