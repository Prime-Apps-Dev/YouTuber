import React, { useState, useRef, useEffect, useId, useCallback } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { sizeTokens, SizeToken, radiusTokens, RadiusToken } from '@/shared/tokens';
import { Portal } from './Portal';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

export interface SelectProps {
  id?: string;
  size?: SizeToken;
  label?: string;
  value?: string;
  defaultValue?: string;
  options: SelectOption[];
  rounded?: RadiusToken;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  onChange?: (e: { target: { value: string } }) => void;
  onValueChange?: (value: string) => void;
}

/**
 * Custom dark select dropdown adhering to minimum 48px height requirement (h-12).
 * Renders options via Portal to ensure menus float above all containers without clipping.
 * Built with 100% solid opaque colors and zero glassmorphism.
 */
export const Select: React.FC<SelectProps> = ({
  id: explicitId,
  size = 'sm', // Default 'sm' is 48px (h-12)
  label,
  value,
  defaultValue,
  options,
  rounded,
  disabled = false,
  className,
  placeholder = 'Выберите...',
  onChange,
  onValueChange,
}) => {
  const generatedId = useId();
  const selectId = explicitId || `select-${generatedId}`;
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUp: boolean;
  }>({
    top: 0,
    left: 0,
    width: 0,
    openUp: false,
  });

  const [internalValue, setInternalValue] = useState(value ?? defaultValue ?? options[0]?.value ?? '');

  useEffect(() => {
    if (value !== undefined) {
      setInternalValue(value);
    }
  }, [value]);

  const selectedOption = options.find((opt) => opt.value === internalValue) || options[0];

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuEstimatedHeight = Math.min(options.length * 44 + 16, 260);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuEstimatedHeight && rect.top > menuEstimatedHeight;

    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 220),
      openUp,
    });
  }, [options.length]);

  const toggleOpen = () => {
    if (disabled) return;
    if (!isOpen) {
      updatePosition();
    }
    setIsOpen(!isOpen);
  };

  const handleSelect = (optionValue: string) => {
    if (disabled) return;
    setInternalValue(optionValue);
    setIsOpen(false);
    onChange?.({ target: { value: optionValue } });
    onValueChange?.(optionValue);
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
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updatePosition]);

  const token = sizeTokens[size] || sizeTokens.sm;
  const radiusClass = rounded ? radiusTokens[rounded] : radiusTokens.md;

  return (
    <div className="w-full flex flex-col gap-1.5 select-none">
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-semibold tracking-wide text-zinc-700 dark:text-zinc-300 select-none cursor-pointer"
          onClick={toggleOpen}
        >
          {label}
        </label>
      )}

      {/* 48px Trigger Button */}
      <button
        ref={buttonRef}
        type="button"
        id={selectId}
        disabled={disabled}
        onClick={toggleOpen}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={cn(
          'w-full flex items-center justify-between text-left',
          'bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 text-zinc-900 dark:text-zinc-100 text-sm font-medium',
          'transition-all duration-150 cursor-pointer shadow-sm',
          token.height, // Strictly >= 48px
          token.px,
          radiusClass,
          isOpen && 'border-red-500 ring-2 ring-red-500/20 shadow-lg shadow-red-950/40',
          disabled && 'opacity-50 cursor-not-allowed bg-zinc-100 dark:bg-zinc-950 pointer-events-none',
          className
        )}
      >
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <span className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.description && (
            <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate hidden sm:inline">
              ({selectedOption.description})
            </span>
          )}
          {selectedOption?.badge && (
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-red-600 text-white">
              {selectedOption.badge}
            </span>
          )}
        </div>

        <div className={cn('shrink-0 text-zinc-400 transition-transform duration-200', isOpen && 'rotate-180 text-red-500')}>
          <ChevronDown className="w-4 h-4" />
        </div>
      </button>

      {/* Solid Opaque Portal Menu */}
      {isOpen && (
        <Portal>
          <div
            ref={menuRef}
            role="listbox"
            tabIndex={-1}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 99999,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className={cn(
              'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-2xl',
              'p-1.5 flex flex-col gap-1 max-h-64 overflow-y-auto animate-in fade-in-0 duration-100'
            )}
          >
            {options.map((opt) => {
              const isSelected = opt.value === internalValue;
              return (
                <div
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    'flex items-center justify-between p-2.5 rounded-lg text-sm cursor-pointer transition-colors min-h-[40px]',
                    isSelected
                      ? 'bg-red-600 text-white font-semibold shadow-sm'
                      : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white'
                  )}
                >
                  <div className="flex flex-col gap-0.5 min-w-0 pr-2">
                    <span className="truncate">{opt.label}</span>
                    {opt.description && (
                      <span className={cn('text-xs truncate', isSelected ? 'text-red-100' : 'text-zinc-400')}>
                        {opt.description}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {opt.badge && (
                      <span
                        className={cn(
                          'text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded',
                          isSelected ? 'bg-black/30 text-white' : 'bg-zinc-800 text-zinc-300'
                        )}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                  </div>
                </div>
              );
            })}
          </div>
        </Portal>
      )}
    </div>
  );
};

Select.displayName = 'Select';
