import React, { forwardRef, memo } from 'react';
import { cn } from '@/core/utils/cn';
import { radiusTokens, RadiusToken } from '@/shared/tokens';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: RadiusToken;
  interactive?: boolean;
  glow?: boolean;
}

/**
 * Standard card surface following Ekklesienter squircle tokens (rounded-2xl).
 */
export const Card = memo(forwardRef<HTMLDivElement, CardProps>(({
  children,
  className,
  rounded = 'lg', // rounded-2xl (16px)
  interactive = false,
  glow = false,
  ...props
}, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 transition-all duration-150 shadow-sm dark:shadow-none',
        radiusTokens[rounded],
        interactive && 'hover:bg-zinc-50 dark:hover:bg-zinc-800/60 hover:border-zinc-300 dark:hover:border-zinc-700 cursor-pointer',
        glow && 'shadow-lg shadow-red-950/20 border-red-500/30',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}));

Card.displayName = 'Card';
