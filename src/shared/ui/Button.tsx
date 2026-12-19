import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { sizeTokens, SizeToken, radiusTokens, RadiusToken, colorTokens } from '@/shared/tokens';

export type ButtonSize = SizeToken;
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'accent' | 'surface';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: ButtonSize;
  variant?: ButtonVariant;
  square?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  loading?: boolean;
  rounded?: RadiusToken;
}

/**
 * Standardized button component adhering to Ekklesienter design tokens:
 * - All buttons are strictly minimum 48px height (h-12) or larger (h-14, h-16)
 * - Apple HIG tactile press states (active:scale-[0.98])
 * - Full vector icon support via Lucide React
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  children,
  className,
  size = 'sm', // Default 'sm' is 48px (h-12)
  variant = 'secondary',
  square = false,
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  rounded,
  type = 'button',
  ...props
}, ref) => {
  const token = sizeTokens[size] || sizeTokens.sm;

  const sizeClasses = square
    ? cn(token.square, token.padding, token.text)
    : cn(token.height, token.px, token.text);

  const radiusClass = rounded
    ? radiusTokens[rounded]
    : radiusTokens.md; // 12px squircle

  const variantClasses = {
    primary: cn(
      colorTokens.primary,
      'font-semibold active:scale-[0.98] transition-all duration-150'
    ),
    accent: cn(
      colorTokens.accent,
      'font-semibold active:scale-[0.98] transition-all duration-150'
    ),
    secondary: cn(
      colorTokens.secondary,
      'font-medium active:scale-[0.98] transition-all duration-150'
    ),
    surface: cn(
      colorTokens.surface,
      'text-zinc-200 hover:bg-zinc-800/80 font-medium active:scale-[0.98] transition-all duration-150'
    ),
    ghost: cn(
      colorTokens.ghost,
      'font-medium active:scale-[0.98] transition-all duration-150'
    ),
    outline: cn(
      colorTokens.outline,
      'font-medium active:scale-[0.98] transition-all duration-150'
    ),
    danger: cn(
      colorTokens.danger,
      'font-semibold active:scale-[0.98] transition-all duration-150'
    ),
  };

  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 select-none cursor-pointer',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50',
        sizeClasses,
        radiusClass,
        variantClasses[variant],
        isDisabled && 'opacity-50 cursor-not-allowed pointer-events-none active:scale-100',
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className={cn('animate-spin', token.icon)} />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      {children && <span>{children}</span>}
      {!loading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  );
});

Button.displayName = 'Button';
