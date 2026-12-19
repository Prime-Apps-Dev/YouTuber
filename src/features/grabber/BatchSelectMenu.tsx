import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  CheckSquare,
  Check,
  Minus,
  ChevronDown,
  Video,
  Music,
  FileText,
  Subtitles,
  Image as ImageIcon,
} from 'lucide-react';
import { DownloadCategory } from '../../types/grabber';
import { TriState } from '../../store/grabberUtils';
import { Portal } from '../../shared/ui/Portal';
import { cn } from '../../core/utils/cn';

interface BatchSelectMenuProps {
  triStates: Record<DownloadCategory, TriState>;
  onToggleCategory: (category: DownloadCategory) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSetVideoQuality?: (targetHeight: number) => void;
  onSetAudioBitrate?: (targetBitrate: number) => void;
  disabled?: boolean;
}

const CATEGORY_ITEMS: {
  id: DownloadCategory;
  label: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
  iconColor: string;
}[] = [
  { id: 'video', label: 'Видео', hint: 'со звуком (MP4)', icon: Video, iconColor: 'text-red-500 dark:text-red-400' },
  { id: 'audio', label: 'Аудио', hint: 'отдельная дорожка', icon: Music, iconColor: 'text-amber-500 dark:text-amber-400' },
  { id: 'subtitles', label: 'Субтитры', hint: 'SRT', icon: Subtitles, iconColor: 'text-indigo-500 dark:text-indigo-400' },
  { id: 'description', label: 'Описание', hint: 'TXT и таймкоды', icon: FileText, iconColor: 'text-emerald-500 dark:text-emerald-400' },
  { id: 'thumbnail', label: 'Обложка', hint: 'JPG', icon: ImageIcon, iconColor: 'text-blue-500 dark:text-blue-400' },
];

/**
 * Tri-state checkbox dropdown for batch category selection & real-time defaults.
 * Supports checked (checkmark), indeterminate (dash), and unchecked states.
 */
export const BatchSelectMenu: React.FC<BatchSelectMenuProps> = ({
  triStates,
  onToggleCategory,
  onSelectAll,
  onDeselectAll,
  onSetVideoQuality,
  onSetAudioBitrate,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [coords, setCoords] = useState({
    top: 0,
    left: 0,
    width: 260,
    openUp: false,
  });

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight && rect.top > menuHeight;
    const width = Math.max(rect.width, 260);
    const left = Math.min(rect.left, window.innerWidth - width - 12);

    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(12, left),
      width,
      openUp,
    });
  }, []);

  const toggleOpen = () => {
    if (disabled) return;
    if (!isOpen) updatePosition();
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  const activeCount = Object.values(triStates).filter((s) => s !== 'unchecked').length;

  return (
    <div className="relative inline-block select-none">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        aria-haspopup="true"
        aria-expanded={isOpen}
        title="Выбор скачиваемых категорий для всех текущих и новых ссылок"
        className={cn(
          'h-12 px-4 rounded-xl flex items-center gap-2.5 text-sm font-semibold cursor-pointer',
          'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700/80 hover:border-zinc-300 dark:hover:border-zinc-500 text-zinc-800 dark:text-zinc-100',
          'transition-all duration-150 shadow-sm active:scale-[0.98]',
          isOpen && 'border-red-500 ring-2 ring-red-500/20 shadow-lg shadow-red-950/20',
          disabled && 'opacity-50 cursor-not-allowed bg-zinc-100 dark:bg-zinc-950 pointer-events-none'
        )}
      >
        <CheckSquare className="w-4 h-4 text-red-500" />
        <span>Форматы ({activeCount})</span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-zinc-400 transition-transform duration-200',
            isOpen && 'rotate-180 text-red-500'
          )}
        />
      </button>

      {isOpen && (
        <Portal>
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 99999,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-2xl p-1.5 flex flex-col gap-1 overflow-hidden animate-in fade-in-0 duration-100"
          >
            {/* Quick Select All / Deselect All header */}
            <div className="flex items-center justify-between gap-1 px-1 pb-1 border-b border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={onSelectAll}
                className="flex-1 h-8 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Выбрать всё
              </button>
              <button
                type="button"
                onClick={onDeselectAll}
                className="flex-1 h-8 rounded-lg text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-red-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Снять всё
              </button>
            </div>

            {/* Tri-state category checkboxes */}
            {CATEGORY_ITEMS.map(({ id, label, hint, icon: Icon, iconColor }) => {
              const state = triStates[id];
              const isChecked = state === 'checked';
              const isIndeterminate = state === 'indeterminate';

              return (
                <button
                  key={id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={isIndeterminate ? 'mixed' : isChecked}
                  onClick={() => onToggleCategory(id)}
                  className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer text-left w-full min-h-[42px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all',
                        isChecked
                          ? 'bg-red-600 border-red-500 text-white'
                          : isIndeterminate
                            ? 'bg-red-600/80 border-red-500 text-white'
                            : 'bg-white dark:bg-zinc-800 border-zinc-300 dark:border-zinc-600 text-transparent'
                      )}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      {isIndeterminate && <Minus className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    <Icon className={cn('w-4 h-4 shrink-0', iconColor)} />
                    <span className="font-semibold truncate">{label}</span>
                  </div>

                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500 shrink-0">{hint}</span>
                </button>
              );
            })}

            {/* Batch Quality Presets for all packages */}
            {(onSetVideoQuality || onSetAudioBitrate) && (
              <div className="mt-1 pt-2 px-2 pb-1 border-t border-zinc-200 dark:border-zinc-800 flex flex-col gap-2">
                {onSetVideoQuality && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">Видео:</span>
                    <div className="flex items-center gap-1">
                      {[
                        { label: 'Макс', val: 9999 },
                        { label: '1080p', val: 1080 },
                        { label: '720p', val: 720 },
                        { label: '480p', val: 480 },
                      ].map((q) => (
                        <button
                          key={q.val}
                          type="button"
                          onClick={() => onSetVideoQuality(q.val)}
                          className="px-2 py-1 rounded-md text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {onSetAudioBitrate && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">Аудио:</span>
                    <div className="flex items-center gap-1">
                      {[
                        { label: 'Макс', val: 9999 },
                        { label: '160k', val: 160 },
                        { label: '128k', val: 128 },
                      ].map((a) => (
                        <button
                          key={a.val}
                          type="button"
                          onClick={() => onSetAudioBitrate(a.val)}
                          className="px-2 py-1 rounded-md text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-amber-600 hover:text-white transition-colors cursor-pointer"
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Portal>
      )}
    </div>
  );
};
