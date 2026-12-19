import React, { useState, useEffect } from 'react';
import { ShieldCheck, LogIn, LogOut, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';

/**
 * Level 4 In-App YouTube Authentication control.
 * Opens an isolated Electron session window for 18+ / private videos
 * without touching external Chrome/Safari or macOS Keychain.
 */
export const YouTubeAuthSection: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasVisitorCookies, setHasVisitorCookies] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadStatus = async () => {
      try {
        const status = await window.electron?.youtubeAuthStatus?.();
        if (mounted && status) {
          setIsAuthenticated(status.isAuthenticated);
          setHasVisitorCookies(status.hasVisitorCookies);
        }
      } catch {
        // Ignore in non-Electron environments
      }
    };
    void loadStatus();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async () => {
    if (isLoading || !window.electron?.youtubeAuthLogin) return;
    setIsLoading(true);
    try {
      const res = await window.electron.youtubeAuthLogin();
      if (res.authenticated) {
        setIsAuthenticated(true);
        toast.success('Вход в YouTube выполнен! Сессия сохранена внутри приложения.');
      } else if (res.error) {
        toast.error(res.error);
      }
    } catch {
      toast.error('Не удалось открыть окно входа YouTube');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isLoading || !window.electron?.youtubeAuthLogout) return;
    setIsLoading(true);
    try {
      const ok = await window.electron.youtubeAuthLogout();
      if (ok) {
        setIsAuthenticated(false);
        toast.success('Встроенная сессия YouTube очищена');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 flex-wrap">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Встроенная сессия YouTube (Zero-Browser)
          </span>
          {isAuthenticated ? (
            <Badge variant="success" size="sm">Аккаунт подключён</Badge>
          ) : (
            <Badge variant="secondary" size="sm">
              {hasVisitorCookies ? 'Авто-обход + Гостевые куки' : 'Авто-обход активен'}
            </Badge>
          )}
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Обычные видео обходят защиту бота автоматически. Вход нужен только для роликов 18+ или закрытых трансляций.
        </p>
      </div>

      <div className="shrink-0">
        {isAuthenticated ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={isLoading}
            onClick={handleLogout}
            leftIcon={isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
          >
            Выйти
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            disabled={isLoading}
            onClick={handleLogin}
            leftIcon={isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
          >
            Войти в YouTube
          </Button>
        )}
      </div>
    </div>
  );
};
