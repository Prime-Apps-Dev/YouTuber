import React from 'react';
import {
  Terminal,
  CheckCircle2,
  AlertCircle,
  Download,
  ShieldCheck,
  ExternalLink,
  X,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useSetupWizard } from './useSetupWizard';
import { Portal } from '../../shared/ui/Portal';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { Badge } from '../../shared/ui/Badge';
import { Select } from '../../shared/ui/Select';

interface SetupWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SetupWizardModal: React.FC<SetupWizardModalProps> = ({ isOpen, onClose }) => {
  const {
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
    installYtdlp,
    installFfmpeg,
    installHomebrew,
    openPrivacy,
    selectBrowser,
    checkTools,
  } = useSetupWizard();

  if (!isOpen) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
        <div className="relative w-full max-w-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-amber-600 flex items-center justify-center text-white shadow-md shadow-red-950/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Мастер настройки YouTuber</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Подготовка движка загрузки и обхода ограничений YouTube</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-6 overflow-y-auto space-y-4 text-sm">
            {/* 1. yt-dlp */}
            <Card className="p-4 flex flex-col gap-3 bg-zinc-950/50 border-zinc-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Terminal className="w-5 h-5 text-red-500" />
                  <div>
                    <h4 className="font-semibold text-zinc-100">1. Движок yt-dlp</h4>
                    <span className="text-xs text-zinc-400">Основной загрузчик видео, аудио и субтитров</span>
                  </div>
                </div>
                {isYtdlpReady ? (
                  <Badge variant="success" size="md">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Готов
                  </Badge>
                ) : (
                  <Badge variant="danger" size="md">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Не найден
                  </Badge>
                )}
              </div>

              {!isYtdlpReady && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1 border-t border-zinc-800/60">
                  <span className="text-xs text-zinc-400">
                    Скачать официальный универсальный бинарник в папку приложения (без Homebrew).
                  </span>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={installYtdlp}
                    loading={isInstallingYtdlp}
                    leftIcon={<Download className="w-4 h-4" />}
                    className="shrink-0"
                  >
                    Установить в 1 клик
                  </Button>
                </div>
              )}
            </Card>

            {/* 2. ffmpeg */}
            <Card className="p-4 flex flex-col gap-3 bg-zinc-950/50 border-zinc-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h4 className="font-semibold text-zinc-100">2. Конвертер ffmpeg</h4>
                    <span className="text-xs text-zinc-400">Склейка 1080p, 2K и 4K видео со звуком в MP4</span>
                  </div>
                </div>
                {isFfmpegReady ? (
                  <Badge variant="success" size="md">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Готов
                  </Badge>
                ) : (
                  <Badge variant="danger" size="md">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Не найден
                  </Badge>
                )}
              </div>

              {!isFfmpegReady && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1 border-t border-zinc-800/60">
                  <span className="text-xs text-zinc-400">
                    Скачать готовый статический бинарник (~25 МБ) в папку приложения (без Homebrew).
                  </span>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={installFfmpeg}
                    loading={isInstallingFfmpeg}
                    leftIcon={<Download className="w-4 h-4" />}
                    className="shrink-0"
                  >
                    Установить в 1 клик (10 сек)
                  </Button>
                </div>
              )}
            </Card>

            {/* 3. Cookies & Browser Access */}
            <Card className="p-4 flex flex-col gap-3 bg-zinc-950/50 border-zinc-800">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-zinc-100">3. Авторизация и Cookies (Обход блокировок)</h4>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    YouTube часто блокирует анонимные запросы («Sign in to confirm you&apos;re not a bot»).
                    Сессионные куки снимают ограничения скорости и открывают доступ к закрытым видео.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <Select
                  label="Браузер для сессионных Cookies"
                  value={settings.browserForCookies || 'none'}
                  onChange={(e) => selectBrowser(e.target.value as any)}
                  options={[
                    { value: 'none', label: 'Без куки (Рекомендуется)', description: 'Быстро и без 403 ошибок' },
                    { value: 'chrome', label: 'Google Chrome', description: 'Только если требуется вход' },
                    { value: 'safari', label: 'Safari', description: 'macOS стандарт' },
                    { value: 'brave', label: 'Brave', description: 'Chromium' },
                    { value: 'edge', label: 'Edge', description: 'Chromium' },
                    { value: 'firefox', label: 'Firefox', description: 'Gecko' },
                  ]}
                />

                <div className="flex flex-col justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={openPrivacy}
                    leftIcon={<ExternalLink className="w-4 h-4" />}
                    className="w-full text-xs"
                  >
                    Настройки конфиденциальности macOS
                  </Button>
                </div>
              </div>
            </Card>

            {/* Install logs terminal view */}
            {installLogs.length > 0 && (
              <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-sans tabular-nums text-[11px] text-zinc-700 dark:text-zinc-300 max-h-28 overflow-y-auto space-y-1">
                {installLogs.map((log, i) => (
                  <div key={i} className="leading-tight text-zinc-600 dark:text-zinc-400">
                    <span className="text-emerald-500 mr-1.5">&gt;</span>
                    {log}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70">
            <Button
              size="sm"
              variant="ghost"
              onClick={checkTools}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Перепроверить
            </Button>
            <Button
              size="md"
              variant={isAllReady ? 'primary' : 'secondary'}
              onClick={onClose}
            >
              {isAllReady ? 'Готово к загрузке' : 'Продолжить'}
            </Button>
          </div>
        </div>
      </div>
    </Portal>
  );
};
