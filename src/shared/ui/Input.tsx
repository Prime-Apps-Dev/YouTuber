import React, { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { sizeTokens, SizeToken, radiusTokens, RadiusToken } from '@/shared/tokens';

export type InputSize = SizeToken;

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: InputSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: string | boolean;
  errorMessage?: string;
  helperText?: React.ReactNode;
  label?: React.ReactNode;
  rounded?: RadiusToken;
}

/**
 * Standardized Input component consuming central design tokens:
 * - All inputs are strictly minimum 48px height (h-12) or larger (h-14, h-16)
 * - Custom squircle radius (rounded-xl)
 * - High-contrast dark theme border with subtle red focus ring
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(({
  id: explicitId,
  className,
  size = 'sm', // Default 'sm' is 48px (h-12)
  leftIcon,
  rightIcon,
  error,
  errorMessage,
  helperText,
  label,
  rounded,
  disabled,
  ...props
}, ref) => {
  const generatedId = useId();
  const inputId = explicitId || `input-${generatedId}`;
  const token = sizeTokens[size] || sizeTokens.sm;
  const radiusClass = rounded ? radiusTokens[rounded] : radiusTokens.md;

  const hasError = Boolean(error || errorMessage);
  const displayError = typeof error === 'string' ? error : errorMessage;

  return (
    <div className="w-full flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold tracking-wide text-zinc-700 dark:text-zinc-300 select-none flex items-center justify-between"
        >
          <span>{label}</span>
        </label>
      )}

      <div className="relative flex items-center w-full">
        {leftIcon && (
          <div className="absolute left-3.5 text-zinc-400 pointer-events-none flex items-center justify-center">
            {leftIcon}
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          className={cn(
            'w-full bg-white dark:bg-zinc-900/80 border text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-sm font-medium transition-all duration-150',
            token.height, // Strictly >= 48px
            radiusClass,
            leftIcon ? 'pl-12' : 'pl-4',
            (rightIcon || hasError) ? 'pr-12' : 'pr-4',
            hasError
              ? 'border-red-500/80 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
              : 'border-zinc-300 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700 focus:border-red-500/80 focus:ring-2 focus:ring-red-500/20',
            disabled && 'opacity-50 cursor-not-allowed bg-zinc-100 dark:bg-zinc-950/60',
            className
          )}
          {...props}
        />

        <div className="absolute right-3.5 flex items-center gap-1.5 text-zinc-400">
          {hasError ? (
            <AlertCircle className="w-5 h-5 text-red-500" />
          ) : (
            rightIcon
          )}
        </div>
      </div>

      {hasError && displayError && (
        <p className="text-xs text-red-400 font-medium px-1 flex items-center gap-1">
          {displayError}
        </p>
      )}

      {!hasError && helperText && (
        <p className="text-xs text-zinc-500 font-normal px-1">
          {helperText}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';
