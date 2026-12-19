import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/core/utils/cn';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: string;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Custom tactile squircle checkbox following Ekklesienter design tokens.
 * Supports sm (20px), md (24px), and lg (48px) geometry with red glow active state.
 */
export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: {
      box: 'w-5 h-5 rounded-md',
      icon: 'w-3.5 h-3.5 stroke-[3]',
    },
    md: {
      box: 'w-6 h-6 rounded-lg',
      icon: 'w-4 h-4 stroke-[3]',
    },
    lg: {
      box: 'w-12 h-12 rounded-2xl',
      icon: 'w-6 h-6 stroke-[3]',
    },
  }[size];

  return (
    <label
      className={cn(
        'inline-flex items-center gap-3 select-none cursor-pointer group',
        disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
        className
      )}
      onClick={(e) => {
        if (!disabled) {
          e.preventDefault();
          onChange(!checked);
        }
      }}
    >
      {/* Sized custom squircle checkbox */}
      <div
        className={cn(
          sizeClasses.box,
          'border flex items-center justify-center shrink-0',
          'transition-all duration-200 cursor-pointer shadow-sm active:scale-95',
          checked
            ? 'bg-red-600 border-red-500 text-white shadow-sm ring-2 ring-red-500/20'
            : 'bg-white dark:bg-zinc-800/80 border-zinc-300 dark:border-zinc-700 group-hover:border-zinc-400 dark:group-hover:border-zinc-500 group-hover:bg-zinc-50 dark:group-hover:bg-zinc-800 text-transparent'
        )}
      >
        <Check
          className={cn(
            sizeClasses.icon,
            'transition-all duration-200',
            checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          )}
        />
      </div>

      {(label || description) && (
        <div className="flex flex-col gap-0.5">
          {label && (
            <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
              {label}
            </span>
          )}
          {description && <span className="text-xs text-zinc-500 dark:text-zinc-400">{description}</span>}
        </div>
      )}
    </label>
  );
};

