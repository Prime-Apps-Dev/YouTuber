import { useState, useEffect, useCallback } from 'react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { toast } from 'sonner';

export function useSetupWizard() {
  const { toolsInfo, settings, checkTools, updateSettings } = useSettingsStore();
  const [isInstallingYtdlp, setIsInstallingYtdlp] = useState(false);
  const [isInstallingFfmpeg, setIsInstallingFfmpeg] = useState(false);
  const [isInstallingBrew, setIsInstallingBrew] = useState(false);
  const [installLogs, setInstallLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!window.electron?.onInstallLog) return;
    const cleanup = window.electron.onInstallLog((log) => {
      setInstallLogs((prev) => [...prev.slice(-15), log]);
    });
    return cleanup;
  }, []);

  const handleInstallHomebrew = useCallback(async () => {
    if (!window.electron?.installHomebrew || isInstallingBrew) return;
    setIsInstallingBrew(true);
    setInstallLogs((prev) => [...prev, 'Открытие Терминала для установки Homebrew...']);

    try {
      const res = await window.electron.installHomebrew();
      if (res.success) {
        toast.info('В окне Терминала запущен установщик Homebrew. Введите пароль Mac и нажмите Enter.');
      } else {
        toast.error(`Ошибка запуска: ${res.error || 'Не удалось открыть Терминал'}`);
      }
    } catch (err: any) {
      toast.error(`Ошибка: ${err.message}`);
    } finally {
      setIsInstallingBrew(false);
    }
  }, [isInstallingBrew]);

  const handleInstallYtdlp = useCallback(async () => {
    if (!window.electron?.installYtdlp || isInstallingYtdlp) return;
    setIsInstallingYtdlp(true);
    setInstallLogs((prev) => [...prev, 'Начало установки yt-dlp...']);

    try {
      const res = await window.electron.installYtdlp();
      if (res.success) {
        toast.success('yt-dlp успешно установлен!');
        await checkTools();
      } else {
        toast.error(`Ошибка установки yt-dlp: ${res.error || 'Неизвестная ошибка'}`);
      }
    } catch (err: any) {
      toast.error(`Ошибка: ${err.message}`);
    } finally {
      setIsInstallingYtdlp(false);
    }
  }, [isInstallingYtdlp, checkTools]);

  const handleInstallFfmpeg = useCallback(async () => {
    if (!window.electron?.installFfmpeg || isInstallingFfmpeg) return;
    setIsInstallingFfmpeg(true);
    setInstallLogs((prev) => [...prev, 'Запуск установки ffmpeg...']);

    try {
      const res = await window.electron.installFfmpeg();
      if (res.success) {
        toast.success('ffmpeg успешно установлен!');
        await checkTools();
      } else {
        toast.error(`Ошибка: ${res.error || 'Не удалось установить ffmpeg'}`);
      }
    } catch (err: any) {
      toast.error(`Ошибка: ${err.message}`);
    } finally {
      setIsInstallingFfmpeg(false);
    }
  }, [isInstallingFfmpeg, checkTools]);

  const handleOpenPrivacy = useCallback(() => {
    if (window.electron?.openSystemPrivacy) {
      window.electron.openSystemPrivacy();
      toast.info('Открыты Системные настройки macOS (Конфиденциальность)');
    }
  }, []);

  const handleSelectBrowser = useCallback(
    (browser: 'chrome' | 'safari' | 'brave' | 'edge' | 'firefox' | 'none') => {
      updateSettings({ browserForCookies: browser });
    },
    [updateSettings]
  );

  const isYtdlpReady = Boolean(toolsInfo?.isYtdlpAvailable);
  const isFfmpegReady = Boolean(toolsInfo?.isFfmpegAvailable);
  const isBrewReady = Boolean(toolsInfo?.isBrewAvailable);
  const isAllReady = isYtdlpReady && isFfmpegReady;

  return {
    toolsInfo,
    settings,
    isInstallingYtdlp,
    isInstallingFfmpeg,
    isInstallingBrew,
    installLogs,
    isYtdlpReady,
    isFfmpegReady,
    isBrewReady,
    isAllReady,
    installYtdlp: handleInstallYtdlp,
    installFfmpeg: handleInstallFfmpeg,
    installHomebrew: handleInstallHomebrew,
    openPrivacy: handleOpenPrivacy,
    selectBrowser: handleSelectBrowser,
    checkTools,
  };
}
