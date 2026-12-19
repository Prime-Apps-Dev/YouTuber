/**
 * Design Tokens for YouTuber
 * 
 * Strict alignment with Ekklesienter design tokens:
 * - Minimum interactive target: 48px (h-12)
 * - Standard form target: 56px (h-14)
 * - Hero/large target: 64px (h-16)
 * - Canonical Apple squircle radiuses (rounded-xl, rounded-2xl)
 * - Zinc neutral background with YouTube Red / Amber accents
 */

export const sizeTokens = {
  sm: {
    height: 'h-12', // 48px (Primary minimum touch target)
    heightPx: 48,
    square: 'w-12 h-12',
    icon: 'w-5 h-5',
    text: 'text-sm',
    padding: 'p-3',
    px: 'px-4',
    py: 'py-3',
  },
  md: {
    height: 'h-14', // 56px (Standard Form Canon)
    heightPx: 56,
    square: 'w-14 h-14',
    icon: 'w-5 h-5',
    text: 'text-base',
    padding: 'p-4',
    px: 'px-5',
    py: 'py-4',
  },
  lg: {
    height: 'h-16', // 64px (Large Touch / Hero Canon)
    heightPx: 64,
    square: 'w-16 h-16',
    icon: 'w-6 h-6',
    text: 'text-lg',
    padding: 'p-5',
    px: 'px-6',
    py: 'py-5',
  },
} as const;

export type SizeToken = keyof typeof sizeTokens;

export const radiusTokens = {
  sm: 'rounded-lg',   // 8px
  md: 'rounded-xl',   // 12px (Canonical Input squircle)
  lg: 'rounded-2xl',  // 16px (Canonical Card squircle)
  xl: 'rounded-3xl',  // 24px (Large panels/modals)
  full: 'rounded-full',
} as const;

export type RadiusToken = keyof typeof radiusTokens;

export const colorTokens = {
  primary: 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/30',
  accent: 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/30',
  secondary: 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700/80 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700/50',
  surface: 'bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800/80 text-zinc-900 dark:text-zinc-100',
  danger: 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-950/30',
  ghost: 'bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300',
  outline: 'bg-transparent border border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 text-zinc-800 dark:text-zinc-200',
} as const;

export default {
  sizeTokens,
  radiusTokens,
  colorTokens,
};
