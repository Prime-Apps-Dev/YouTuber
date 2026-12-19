import React, { useState } from 'react';
import { ListPlus, X, Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Portal } from '../../shared/ui/Portal';
import { Card } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { extractSupportedUrls } from '../../store/grabberUtils';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (urls: string[]) => void;
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
}) => {
  const [inputText, setInputText] = useState('');

  if (!isOpen) return null;

  const detectedUrls = extractSupportedUrls(inputText);

  const handlePasteClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setInputText((prev) => (prev ? `${prev}\n${clip}` : clip));
      }
    } catch {
      toast.error('Не удалось прочитать буфер обмена');
    }
  };

  const handleConfirm = () => {
    if (detectedUrls.length === 0) {
      toast.error('В тексте не найдено ссылок на YouTube');
      return;
    }
    onImport(detectedUrls);
    setInputText('');
    onClose();
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
        <Card className="w-full max-w-lg p-6 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-red-500">
              <div className="p-2.5 rounded-xl bg-red-600/15 border border-red-500/20">
                <ListPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Массовый импорт ссылок
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Вставьте список ссылок (каждая с новой строки или сплошным текстом)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`https://www.youtube.com/watch?v=...\nhttps://youtu.be/...\nhttps://www.youtube.com/playlist?list=...`}
            rows={8}
            className="w-full p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-200 text-xs font-sans placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-red-500/50 resize-none transition-colors"
          />

          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <button
              type="button"
              onClick={handlePasteClipboard}
              className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Вставить из буфера
            </button>

            <span className="font-sans tabular-nums">
              Распознано ссылок:{' '}
              <strong className="text-zinc-900 dark:text-zinc-100">{detectedUrls.length}</strong>
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
            <Button size="sm" variant="ghost" onClick={onClose}>
              Отмена
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleConfirm}
              disabled={detectedUrls.length === 0}
              leftIcon={<Check className="w-4 h-4" />}
            >
              Добавить в Захват ссылок ({detectedUrls.length})
            </Button>
          </div>
        </Card>
      </div>
    </Portal>
  );
};

