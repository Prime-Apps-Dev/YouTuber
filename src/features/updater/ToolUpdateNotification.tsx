import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, RefreshCw, X, ArrowUpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { ToolUpdateStatus } from '../../types/electron';
import { useSettingsStore } from '../../store/useSettingsStore';

export const ToolUpdateNotification: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<ToolUpdateStatus | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [statusLog, setStatusLog] = useState('');
  const { checkTools } = useSettingsStore();

  const checkForUpdates = useCallback(async () => {
    if (!window.electron?.checkToolUpdates) return;
    try {
      const res = await window.electron.checkToolUpdates();
      if (res && res.hasUpdate) {
        setUpdateInfo(res);
      } else {
        setUpdateInfo(null);
      }
    } catch {
      // Quiet fail on network/offline
    }
  }, []);

  useEffect(() => {
    checkForUpdates();
    const interval = setInterval(checkForUpdates, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [checkForUpdates]);

  const handleUpdate = async () => {
    if (!window.electron?.installYtdlp || isUpdating) return;
    setIsUpdating(true);
    setStatusLog('Загрузка обновления...');

    const unsubscribe = window.electron.onInstallLog?.((log: string) => {
      setStatusLog(log);
    });

    try {
      const res = await window.electron.installYtdlp();
      if (res.success) {
        toast.success(`yt-dlp успешно обновлен до ${updateInfo?.latestVersion || 'актуальной версии'}!`);
        await checkTools();
        setUpdateInfo(null);
      } else {
        toast.error(`Ошибка обновления: ${res.error || 'Неизвестный сбой'}`);
      }
    } catch (err: any) {
      toast.error(`Сбой обновления: ${err.message}`);
    } finally {
      unsubscribe?.();
      setIsUpdating(false);
      setStatusLog('');
    }
  };

  if (!updateInfo || isDismissed) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 max-w-sm w-full animate-in fade-in slide-in-from-bottom-5 duration-300">
      <Card className="p-4 bg-white/95 dark:bg-zinc-900/95 border-red-500/30 shadow-2xl backdrop-blur-md flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-red-500 dark:text-red-400">
            <div className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20">
              <Sparkles className="w-4 h-4 text-red-500 dark:text-red-400" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Доступно обновление yt-dlp
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-sans tabular-nums">
                v{updateInfo.latestVersion} (текущая: v{updateInfo.currentVersion || 'старая'})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1 rounded-lg transition-colors cursor-pointer"
            title="Скрыть до перезапуска"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          YouTube обновил алгоритмы проверки плеера. Обновите движок для устранения ошибок 403 Forbidden.
        </p>

        {statusLog && (
          <div className="text-[11px] font-sans tabular-nums text-amber-600 dark:text-amber-400 truncate bg-zinc-100 dark:bg-zinc-950/60 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-800">
            {statusLog}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <Button
            size="sm"
            variant="primary"
            onClick={handleUpdate}
            disabled={isUpdating}
            loading={isUpdating}
            leftIcon={!isUpdating ? <ArrowUpCircle className="w-4 h-4" /> : undefined}
            className="w-full justify-center"
          >
            {isUpdating ? 'Обновление...' : 'Обновить в 1 клик'}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsDismissed(true)}
            disabled={isUpdating}
          >
            Позже
          </Button>
        </div>
      </Card>
    </div>
  );
};
