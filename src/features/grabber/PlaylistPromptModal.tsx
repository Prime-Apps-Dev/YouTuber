import React, { useState } from 'react';
import { ListVideo, Video, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Portal } from '../../shared/ui/Portal';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';

interface PlaylistPromptModalProps {
  isOpen: boolean;
  url: string | null;
  onClose: () => void;
  onSelectSingle: (url: string) => void;
  onSelectPlaylist: (urls: string[], playlistTitle: string) => void;
}

export const PlaylistPromptModal: React.FC<PlaylistPromptModalProps> = ({
  isOpen,
  url,
  onClose,
  onSelectSingle,
  onSelectPlaylist,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen || !url) return null;

  const handleSingle = () => {
    onSelectSingle(url);
    onClose();
  };

  const handlePlaylist = () => {
    if (!window.electron?.scrapePlaylist) {
      toast.error('Функция парсинга плейлистов недоступна');
      return;
    }

    const targetUrl = url;
    onClose();

    const toastId = toast.loading('Извлечение ссылок из плейлиста...');
    void window.electron
      .scrapePlaylist(targetUrl)
      .then((res) => {
        toast.dismiss(toastId);
        if (res && res.urls.length > 0) {
          onSelectPlaylist(res.urls, res.title);
        } else {
          toast.warning('В плейлисте не найдено доступных видео');
        }
      })
      .catch((err: any) => {
        toast.dismiss(toastId);
        toast.error(`Ошибка чтения плейлиста: ${err?.message || 'неизвестная ошибка'}`);
      });
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
        <Card className="w-full max-w-md p-6 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-red-600/15 text-red-500 border border-red-500/20">
                <ListVideo className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Обнаружен плейлист YouTube
                </h3>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-sans truncate max-w-xs">
                  {url}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
            В ссылке содержится плейлист. Как вы хотите его обработать?
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={handleSingle}
              disabled={isLoading}
              leftIcon={<Video className="w-4 h-4" />}
              className="w-full sm:w-1/2 justify-center"
            >
              Только это видео
            </Button>

            <Button
              size="sm"
              variant="primary"
              onClick={handlePlaylist}
              disabled={isLoading}
              loading={isLoading}
              leftIcon={!isLoading ? <ListVideo className="w-4 h-4" /> : undefined}
              className="w-full sm:w-1/2 justify-center"
            >
              Весь плейлист
            </Button>
          </div>
        </Card>
      </div>
    </Portal>
  );
};

