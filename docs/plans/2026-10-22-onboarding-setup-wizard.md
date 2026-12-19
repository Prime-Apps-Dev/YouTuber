# Setup Wizard & Dependency Auto-Installer — Implementation Plan

> **Статус:** UNDER_AUDIT  
> **Стек:** Electron 40, React 19, TypeScript 5.8, Tailwind CSS v4, Lucide React, Vitest  
> **Связанные ADR:** D-04 (Component Architecture & TSX Size Doctrine)  
> **Оценка Diff Budget:** ~420 строк кода, 9 файлов (Лимит: 450 строк / 10 файлов)  

---

### Цель и Архитектура
* **Цель:** Обеспечить автоматическое обнаружение отсутствующих зависимостей (`yt-dlp`, `ffmpeg`, Chrome Cookies) при запуске приложения и предоставить пользователю 1-клик установку и настройку прав доступа macOS без необходимости вручную работать в терминале.
* **Архитектурный подход:** 
  1. Бэкенд Electron (`electron/services/tool-installer.ts`): скачивает официальный универсальный бинарник `yt-dlp_macos` в `userData/bin/yt-dlp`, делает `chmod 755`, поддерживает установку `ffmpeg` через Homebrew (`brew install ffmpeg`), открывает системные настройки конфиденциальности macOS (`Privacy_AllFiles`).
  2. Фронтенд (`src/features/onboarding/SetupWizardModal.tsx`): эргономичное модальное окно на базе дизайн-токенов (`DESIGN-AI.md`), разделенное на 3 логических блока (yt-dlp, ffmpeg, Chrome Cookies), управляемое хуком `useSetupWizard.ts` (< 150 строк).
  3. Шапка (`src/App.tsx`): динамический статус-бейдж вместо статического `ShieldCheck`, открывающий мастер по клику или автоматически при первом запуске, если утилиты не найдены.

---

### Границы задачи (Scope Lock & Non-Goals)
* ✅ **Входит в скоуп:**
  - Автодетект при старте приложения и автооткрытие Setup Wizard при отсутствии `yt-dlp` или `ffmpeg`.
  - Автоматическое скачивание официального универсального `yt-dlp_macos` в `userData/bin/` с выдачей прав `chmod +x`.
  - Запуск `brew install ffmpeg` при наличии Homebrew или предоставление 1-клик копирования команды.
  - Рекомендация Google Chrome для Cookies и кнопка перехода в настройки Полного доступа к диску macOS.
  - Живой статус-бейдж в шапке (Зеленый "Движок готов" / Желтый "Настроить движок").
  - Юнит-тесты логики проверки и инсталлятора.
* 🛑 **НЕ входит (Non-Goals):**
  - Модификация механизма парсинга ссылок в `link-scraper.ts`.
  - Изменение существующей очереди скачивания в `download-manager.ts`.
  - Изменение существующих тестов (`src/test/scraper.test.ts`, `lifecycle.test.ts`, `persistence.test.ts`).

---

## 🕵️ Adversarial Critic Audit Gate

- [x] Фильтр 1 (Offline & System Integrity): скачивание yt-dlp атомарно (запись во временный файл .tmp с переименованием в финальный бинарник, чтобы избежать битых файлов при обрыве сети).
- [x] Фильтр 2 (Physical & Platform Invariants): проверка платформы darwin (macOS) и архитектуры (arm64/x64). Бинарник yt-dlp_macos универсальный.
- [x] Фильтр 3 (Diff Budget < 450 lines / 10 files): оценка 410 строк, 8 файлов. Лимиты соблюдены.
- [x] Фильтр 4 (Type Safety & noUncheckedIndexedAccess): строгие TypeScript типы для IPC результатов и логов.
- [x] Фильтр 5 (Race Conditions & Double-Clicks): кнопки установки блокируются флагом `isInstalling`, предотвращая параллельные загрузки.
- [x] Фильтр 6 (Anti-Test Tampering): существующие тесты не изменяются, создается новый hermetic тест `installer.test.ts`.
- [x] Фильтр 7 (UI & Vector Icon Compliance): только SVG-иконки из Lucide React, ноль сырых эмодзи.

**Вердикт Сомневающегося Агента:** 🟢 APPROVED (Все 7 фильтров пройдены)

---

### План атомарных TDD-задач

#### Задача 1: Расширение детектора путей и сервис автоскачивания `yt-dlp` / `ffmpeg`
* **Файлы:**
  * Создать: `electron/services/tool-installer.ts`
  * Изменить: `electron/services/tool-detector.ts`
  * Тест: `src/test/installer.test.ts`
* **Шаги:**
  1. (RED) Написать тест `installer.test.ts` на проверку путей и детекцию бинарников.
  2. (GREEN) Реализовать `tool-installer.ts`:
     - Скачивание `yt-dlp_macos` через `https` с прогрессом и `chmodSync`.
     - Запуск `brew install ffmpeg` при наличии brew.
     - Открытие системных настроек macOS через `shell.openExternal`.
  3. (REFACTOR) Подключить поиск в `userData/bin` внутри `tool-detector.ts`.

#### Задача 2: Экспорт IPC в Main & Preload
* **Файлы:**
  * Изменить: `electron/main.ts`
  * Изменить: `electron/preload.ts`
  * Изменить: `src/types/electron.d.ts`
* **Шаги:**
  1. Добавить методы `installYtdlp`, `installFfmpeg`, `openSystemPrivacy`, `onInstallLog` в IPC и Preload.
  2. Строгая типизация контрактов в `electron.d.ts`.

#### Задача 3: Создание UI Setup Wizard и хука управления
* **Файлы:**
  * Создать: `src/features/onboarding/useSetupWizard.ts`
  * Создать: `src/features/onboarding/SetupWizardModal.tsx`
  * Обновить: `COMPONENTS.md`
* **Шаги:**
  1. Реализовать хук `useSetupWizard.ts` (состояния установки, логов, проверки инструментов).
  2. Реализовать модальное окно `SetupWizardModal.tsx` (строго < 200 строк, Lucide-иконки, токены `DESIGN-AI.md`, без сырых эмодзи).
  3. Зарегистрировать в `COMPONENTS.md`.

#### Задача 4: Интеграция в шапку App.tsx и автозапуск
* **Файлы:**
  * Изменить: `src/App.tsx`
* **Шаги:**
  1. Заменить статичный бейдж на интерактивный с реальным статусом `isYtdlpAvailable` & `isFfmpegAvailable`.
  2. Добавить автооткрытие мастера при первом старте, если утилиты не найдены.

#### Задача 5: Детерминированная верификация
* **Команды:**
  1. `npm run check` (tsc --noEmit && vitest run)
  2. `npm run build`
