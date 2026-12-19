import React, { useRef, useState, useEffect, useCallback } from 'react';
import { cn } from '../../core/utils/cn';

export interface SliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  mode?: 'block' | 'track';
  label?: string;
  unit?: string;
  formatValue?: (val: number) => string;
  defaultValue?: number;
  className?: string;
  showStops?: boolean;
}

/**
 * Standardized 48px tactile Slider component following Ekklesienter / YakMoney tokens:
 * - mode="block": strictly 48px (h-12) block slider with vertical ruler tick marks,
 *   smooth left-to-right accent fill, and tactile drag calculation.
 */
export const Slider: React.FC<SliderProps> = ({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  onChangeEnd,
  mode = 'block',
  label,
  unit = '',
  formatValue,
  defaultValue,
  className,
  showStops = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const valueRef = useRef(value);
  valueRef.current = value;

  const fraction = Math.max(0, Math.min(1, (value - min) / ((max - min) || 1)));

  const calculateValue = useCallback((clientX: number) => {
    if (!containerRef.current) return valueRef.current;
    const rect = containerRef.current.getBoundingClientRect();
    const rawFraction = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const rawVal = min + rawFraction * (max - min);
    const stepped = Math.round(rawVal / step) * step;
    return Math.max(min, Math.min(max, parseFloat(stepped.toFixed(4))));
  }, [min, max, step]);

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    isDraggingRef.current = true;
    const newVal = calculateValue(e.clientX);
    onChange(newVal);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) {
      onChange(calculateValue(e.clientX));
    }
  };

  const handlePointerUp = () => {
    if (isDragging) {
      setIsDragging(false);
      isDraggingRef.current = false;
      onChangeEnd?.(valueRef.current);
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    const onMove = (e: PointerEvent) => {
      const val = calculateValue(e.clientX);
      onChange(val);
    };

    const onUp = (e: PointerEvent) => {
      const finalVal = calculateValue(e.clientX);
      onChange(finalVal);
      setIsDragging(false);
      isDraggingRef.current = false;
      onChangeEnd?.(finalVal);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isDragging, calculateValue, onChange, onChangeEnd]);

  const percentage = fraction * 100;
  const stops = [0, 20, 40, 60, 80, 100];

  const formatted = formatValue
    ? formatValue(value)
    : `${value}${unit}`;

  return (
    <div className={cn('space-y-1.5 w-full select-none', className)}>
      {label && (
        <div className="flex items-center justify-between px-1 gap-2 whitespace-nowrap overflow-hidden">
          <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider truncate">
            {label}
          </span>
          <span className="text-xs font-bold text-white bg-red-600/35 border border-red-500/60 px-2.5 py-0.5 rounded-lg tabular-nums shadow-sm shrink-0">
            {formatted}
          </span>
        </div>
      )}

      {/* 48px height track container (h-12) */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={() => {
          if (defaultValue !== undefined) {
            onChange(defaultValue);
            onChangeEnd?.(defaultValue);
          }
        }}
        className={cn(
          'relative h-12 w-full bg-zinc-100 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-700/60 rounded-xl overflow-hidden cursor-pointer group',
          'transition-all duration-150 active:scale-[0.99]',
          isDragging && 'border-red-500/80 ring-2 ring-red-500/20 shadow-lg shadow-red-950/30'
        )}
      >
        {/* Subtle Track Fill */}
        <div
          className={cn('absolute inset-0 bg-red-600/20', !isDragging && 'transition-all duration-150')}
          style={{ width: `${percentage}%` }}
        />

        {/* Main Red Accent Fill */}
        <div
          className={cn(
            'absolute inset-y-0 left-0 bg-red-600 shadow-[0_0_20px_rgba(239,68,68,0.4)]',
            !isDragging && 'transition-all duration-150'
          )}
          style={{ width: `${percentage}%` }}
        />

        {/* Vertical ruler tick marks top-to-bottom across the track */}
        {showStops && (
          <div className="absolute inset-0 flex justify-between px-0 pointer-events-none">
            {stops.map((stop) => (
              <div
                key={stop}
                className={cn(
                  'h-full w-px transition-colors duration-200',
                  percentage >= stop ? 'bg-zinc-900/40' : 'bg-white/10'
                )}
                style={{
                  position: 'absolute',
                  left: `${stop}%`,
                  transform: stop === 100 ? 'translateX(-100%)' : stop === 0 ? 'none' : 'translateX(-50%)',
                }}
              />
            ))}
          </div>
        )}


        {/* Center Value - Bold Pure White with High Contrast Drop Shadow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-sm font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] tabular-nums tracking-wide">
            {formatted}
          </span>
        </div>
      </div>
    </div>
  );
};
