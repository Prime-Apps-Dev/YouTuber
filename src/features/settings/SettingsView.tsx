import React, { useEffect } from 'react';
import {
  FolderOpen,
  Sliders,
  Cpu,
  Video,
  Music,
  Terminal,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Zap,
  Trash2,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { toast } from 'sonner';
import { useSettingsStore } from '../../store/useSettingsStore';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { Input } from '../../shared/ui/Input';
import { Select } from '../../shared/ui/Select';
import { Badge } from '../../shared/ui/Badge';
import { Checkbox } from '../../shared/ui/Checkbox';
import { Slider } from '../../shared/ui/Slider';
import { YouTubeAuthSection } from './YouTubeAuthSection';
import { cn } from '../../core/utils/cn';

export const SettingsView: React.FC = () => {
  const {
    settings,
    toolsInfo,
    loadSettings,
    updateSettings,
    pickDownloadDirectory,
    checkTools,
  } = useSettingsStore();

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full pb-16">
      {/* ТЕМА ОФОРМЛЕНИЯ */}
      <Card className="p-6 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600/15 text-indigo-500 border border-indigo-500/20">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Тема оформления</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Выберите подходящую цветовую схему для приложения</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'dark', label: 'Тёмная тема', icon: Moon, desc: 'Классический тёмный режим' },
            { id: 'light', label: 'Светлая тема', icon: Sun, desc: 'Чистый светлый интерфейс' },
            { id: 'system', label: 'Как в системе', icon: Monitor, desc: 'Следовать теме macOS' },
          ].map((themeOption) => {
            const Icon = themeOption.icon;
            const isSelected = (settings.theme || 'dark') === themeOption.id;
            return (
              <button
                key={themeOption.id}
                type="button"
                onClick={() => updateSettings({ theme: themeOption.id as any })}
                className={cn(
                  'h-16 p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left',
                  isSelected
                    ? 'border-red-500 bg-red-500/10 dark:bg-red-500/15 text-zinc-900 dark:text-white shadow-sm ring-1 ring-red-500/30'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-200'
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border',
                    isSelected
                      ? 'bg-red-600 text-white border-red-500 shadow-sm'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold leading-tight truncate">
                    {themeOption.label}
                  </span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                    {themeOption.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 1. ПАПКА ДЛЯ ЗАГРУЗОК */}
      <Card className="p-6 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/15 text-blue-500 border border-blue-500/20">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Папка для загрузок</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Куда сохранять скачанные видео, аудио, субтитры и обложки</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <Input
              size="sm"
              readOnly
              value={settings.downloadDirectory || 'Папка не выбрана'}
              leftIcon={<FolderOpen className="w-5 h-5 text-zinc-400" />}
            />
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={pickDownloadDirectory}
            className="w-full sm:w-auto shrink-0"
          >
            Изменить папку
          </Button>
        </div>
      </Card>

      {/* 2. АВТОМАТИЗАЦИЯ И БУФЕР ОБМЕНА */}
      <Card className="p-6 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-600/15 text-amber-500 border border-amber-500/20">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Автоматизация и буфер обмена</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Быстрый захват ссылок в стиле JDownloader 2</p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Checkbox
            checked={settings.autoClipboardWatch ?? true}
            onChange={(checked) => updateSettings({ autoClipboardWatch: checked })}
            label="Автоматически захватывать ссылки из буфера обмена"
            description="При переходе в приложение ссылки на YouTube из буфера сразу добавляются в Захват ссылок"
          />

          <Checkbox
            checked={settings.autoStartDownloads ?? false}
            onChange={(checked) => updateSettings({ autoStartDownloads: checked })}
            label="Автоматически отправлять в очередь загрузки"
            description="Сразу после анализа ролика формировать задачи по умолчанию и запускать скачивание"
          />

          <Checkbox
            checked={settings.organizeByChannel ?? false}
            onChange={(checked) => updateSettings({ organizeByChannel: checked })}
            label="Создавать подпапки с именами каналов"
            description="Автоматически группировать файлы в подпапки по авторам/каналам"
          />

          <Checkbox
            checked={settings.enableNativeNotifications ?? true}
            onChange={(checked) => updateSettings({ enableNativeNotifications: checked })}
            label="Системные уведомления macOS"
            description="Показывать баннер с кнопкой открытия файла в Finder при завершении скачивания"
          />

          <Checkbox
            checked={settings.sleepOnComplete ?? false}
            onChange={(checked) => updateSettings({ sleepOnComplete: checked })}
            label="Переводить Mac в режим сна после завершения очереди"
            description="Автоматически отправить компьютер в спящий режим после окончания всех активных загрузок"
          />
        </div>
      </Card>

      {/* 3. МНОГОПОТОЧНОСТЬ И СКОРОСТЬ (48px Эклезиантер Скрубберы) */}
      <Card className="p-6 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-red-600/15 text-red-500 border border-red-500/20">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Многопоточность и ускорение</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Управление одновременными загрузками и параллельными фрагментами yt-dlp</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Slider
            label="Одновременные загрузки"
            value={settings.maxConcurrentDownloads}
            min={1}
            max={8}
            step={1}
            formatValue={(val) => `${val} ${val === 1 ? 'файл' : val < 5 ? 'файла' : 'файлов'}`}
            onChange={(val) => updateSettings({ maxConcurrentDownloads: Math.round(val) })}
          />

          <Slider
            label="Потоки на файл"
            value={settings.concurrentFragments}
            min={1}
            max={16}
            step={1}
            formatValue={(val) => `${val} ${val === 1 ? 'поток' : val < 5 ? 'потока' : 'потоков'}`}
            onChange={(val) => updateSettings({ concurrentFragments: Math.round(val) })}
          />
        </div>

        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
          <Slider
            label="Ограничение скорости скачивания"
            value={settings.speedLimit ?? 0}
            min={0}
            max={50}
            step={5}
            formatValue={(val) => (val === 0 ? 'Без ограничений' : `${val} МБ/с`)}
            onChange={(val) => updateSettings({ speedLimit: Math.round(val) })}
          />
        </div>
      </Card>

      {/* 3. ФОРМАТЫ И ОБХОД БЛОКИРОВОК */}
      <Card className="p-6 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-600/15 text-purple-400 border border-purple-500/20">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Форматы и обход бот-защиты</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Начальные значения при парсинге и сессионные куки для YouTube</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Качество видео по умолчанию (со звуком)"
            value={settings.defaultVideoRes}
            onChange={(e) => updateSettings({ defaultVideoRes: e.target.value })}
            options={[
              { value: '2160p', label: '4K (2160p)', description: 'Ultra HD' },
              { value: '1440p', label: '2K (1440p)', description: 'Quad HD' },
              { value: '1080p', label: '1080p Full HD', description: 'Рекомендуется' },
              { value: '720p', label: '720p HD', description: 'Компактное' },
              { value: 'best', label: 'Максимально возможное', description: 'Автовыбор' },
            ]}
          />

          <Select
            label="Формат и качество аудио по умолчанию"
            value={settings.defaultAudioFormat}
            onChange={(e) => updateSettings({ defaultAudioFormat: e.target.value as any })}
            options={[
              { value: 'mp3-320', label: 'MP3 320 kbps', description: 'CBR Высокое качество' },
              { value: 'mp3-256', label: 'MP3 256 kbps', description: 'VBR Стандарт' },
              { value: 'opus-best', label: 'Оригинал Opus', description: 'Исходный поток' },
              { value: 'm4a-best', label: 'Оригинал AAC/M4A', description: 'Apple совместимый' },
            ]}
          />
        </div>

        <Checkbox
          checked={settings.appleCompatibleMp4 ?? true}
          onChange={(checked) => updateSettings({ appleCompatibleMp4: checked })}
          label="Совместимость MP4 с Apple / QuickTime (AAC аудио)"
          description="При склейке видео предпочитает AAC (m4a) вместо Opus, чтобы звук гарантированно работал на macOS и iPhone"
        />

        <Checkbox
          checked={settings.cleanFilenames ?? false}
          onChange={(checked) => updateSettings({ cleanFilenames: checked })}
          label="Убирать ID видео из имени файла"
          description="Сохранять файлы с чистым названием (без технического суффикса [jFjDetXz47Q])"
        />

        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
          <Select
            label="Браузер для сессионных Cookies (опционально)"
            value={settings.browserForCookies || 'none'}
            onChange={(e) => updateSettings({ browserForCookies: e.target.value as any })}
            options={[
              { value: 'none', label: 'Авто-обход без браузера (Рекомендуется)', description: 'Встроенный движок без Keychain' },
              { value: 'chrome', label: 'Google Chrome', description: 'Внешние куки Chrome' },
              { value: 'safari', label: 'Safari', description: 'Встроенный macOS' },
              { value: 'brave', label: 'Brave Browser', description: 'Chromium' },
              { value: 'edge', label: 'Microsoft Edge', description: 'Chromium' },
              { value: 'firefox', label: 'Mozilla Firefox', description: 'Gecko' },
            ]}
          />
        </div>

        <YouTubeAuthSection />
      </Card>

      {/* 4. СИСТЕМНЫЕ УТИЛИТЫ И ДВИЖОК */}
      <Card className="p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-600/15 text-emerald-500 border border-emerald-500/20">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Движок скачивания</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Состояние утилит yt-dlp, ffmpeg и Node JS в операционной системе</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                const res = await window.electron?.clearYtdlpCache();
                if (res?.success) toast.success('Кэш yt-dlp успешно очищен');
                else toast.error('Ошибка очистки кэша: ' + (res?.error || 'неизвестно'));
              }}
              leftIcon={<Trash2 className="w-4 h-4 text-zinc-400" />}
            >
              Очистить кэш
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={checkTools}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Проверить
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 divide-y divide-zinc-800/80 pt-2">
          {/* yt-dlp */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-200">yt-dlp</span>
                {toolsInfo?.ytdlpVersion && (
                  <span className="text-[11px] font-sans tabular-nums px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                    v{toolsInfo.ytdlpVersion}
                  </span>
                )}
              </div>
              <span className="text-xs text-zinc-500 font-sans font-medium truncate max-w-md">
                {toolsInfo?.ytdlpPath || 'Не найден'}
              </span>
            </div>
            {toolsInfo?.isYtdlpAvailable ? (
              <Badge variant="success" size="md">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Активен
              </Badge>
            ) : (
              <Badge variant="danger" size="md">
                <AlertCircle className="w-3.5 h-3.5" />
                Не найден
              </Badge>
            )}
          </div>

          {/* ffmpeg */}
          <div className="flex items-center justify-between pt-3">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-200">ffmpeg (Склейка видео со звуком)</span>
                {toolsInfo?.ffmpegVersion && (
                  <span className="text-[11px] font-sans tabular-nums px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                    {toolsInfo.ffmpegVersion}
                  </span>
                )}
              </div>
              <span className="text-xs text-zinc-500 font-sans font-medium truncate max-w-md">
                {toolsInfo?.ffmpegPath || 'Не найден'}
              </span>
            </div>
            {toolsInfo?.isFfmpegAvailable ? (
              <Badge variant="success" size="md">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Активен
              </Badge>
            ) : (
              <Badge variant="danger" size="md">
                <AlertCircle className="w-3.5 h-3.5" />
                Не найден
              </Badge>
            )}
          </div>

          {/* node challenge solver */}
          <div className="flex items-center justify-between pt-3">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-200">Node JS (Обход ограничений YouTube)</span>
                {toolsInfo?.nodeVersion && (
                  <span className="text-[11px] font-sans tabular-nums px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                    {toolsInfo.nodeVersion}
                  </span>
                )}
              </div>
              <span className="text-xs text-zinc-500 font-sans font-medium truncate max-w-md">
                {toolsInfo?.nodePath || 'Системный Node'}
              </span>
            </div>
            {toolsInfo?.isNodeAvailable ?? Boolean(toolsInfo?.nodePath) ? (
              <Badge variant="success" size="md">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Активен
              </Badge>
            ) : (
              <Badge variant="danger" size="md">
                <AlertCircle className="w-3.5 h-3.5" />
                Не найден
              </Badge>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
