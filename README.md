# NovaSkill Sales Ops Dashboard & Email Bot

Интерактивный одностраничный дашборд для коммерческого директора EdTech-компании **NovaSkill** (решение по переходу с внешнего аутсорс-отдела продаж на собственный in-house штат), дополненный Telegram-ботом базы email и Google Apps Script CRM-таблицей.

- **Живое демо дашборда (без авторизации):** [novaskill-dashboard-seven.vercel.app](https://novaskill-dashboard-seven.vercel.app)
- **Telegram-бот базы email:** [@iloyou1489superbot](https://t.me/iloyou1489superbot)
- **Разработчик:** Иван Ованисянц · Telegram: [@oooo12345oooo](https://t.me/oooo12345oooo)

---

## 1. Дашборд NovaSkill (Задача №1)

Монохромный редакторский отчёт на «открытом холсте» с мгновенным пересчётом сценариев и экспортом управленческого отчёта в PDF:

- **Ключевые KPI (`StatsBand`):** анимированные счётчики (`+91%` рост за лето, `8 ч 40 мин` медиана первого живого ответа, `12 чел.` целевой штат `5/2`), спарклайны и 3-строчная расшифровка при наведении или с клавиатуры.
- **Текущий аутсорс (`OutsourceRadarChart`):** гексагональный 6-осевой радар со Spotlight-инспектором по всем метрикам подрядчика (штат/смена `12 / 9,2`, активность `6,2 ч`, звонки/минуты `96 / 128 мин`, сообщения `118`, SLA `15м / 3ч` — `6% / 34%`, медиана `8 ч 40 мин` и `65%` бот).
- **Динамика потока и Воронка (`HoverTraceBarChart` + `VerticalFunnelCard`):** интерактивная столбиковая диаграмма с пружинной линией-трассировкой (`NumberFlow` + `Recharts`), переключением месяцев (`Июнь`, `Июль`, `Август`) и пиковых режимов запуска (`420` / `690`), а также синхронная воронка конверсии «Горячие заявки» (`100 -> 43`) против «Тёплых контактов» (`100 -> 7`).
- **Калькулятор «Сценарий менеджеров в смене» (`RollingShiftSlider`):** плавный слайдер `4–12` менеджеров с мгновенным перерасчётом полезных часов, загрузки (`%`) и статуса (`Дефицит` / `Баланс` / `Резерв`) при норме `48 ч/день` и `7 ч/смену`.
- **Рекомендация и PDF-экспорт (`RecommendationModal`):** модальное окно с развёрнутым 6-недельным планом перехода и клиентской генерацией кириллического PDF (`NovaSkill_Rekomendaciya.pdf`) на `pdfmake` (встроенный шрифт `Roboto` через `vfs_fonts`).
- **Качество и доступность:** светлая и тёмная темы без мерцания (`theme-freeze`), отключаемые подсказки и фоновые canvas-частицы, `<MotionConfig reducedMotion="user">`, адаптив вплоть до `320px` и полная навигация с клавиатуры по WCAG AA (`focus-trap`, `inert`, `scroll-padding-top`, стрелки в слайдере и графиках).

---

## 2. Telegram-бот базы email + Google Sheets CRM (Задача №2)

Серверный webhook на Vercel API Routes ([`src/app/api/telegram/route.ts`](src/app/api/telegram/route.ts)) + [`google-apps-script/Code.gs`](google-apps-script/Code.gs):

- **Запись в 1 шаг:** любой email (или сразу несколько внутри обычного текста) нормализуется, обогащается доменом и контекстом и сразу записывается на лист «Задача 2» с временем по МСК (`dd.MM.yyyy HH:mm:ss`) и статусом `Новый` / `Повторный`.
- **Контроль опечаток:** при частых опечатках доменов (`gmai.com`, `yadex.ru`, `mal.ru`) не блокирует запись, но предупреждает пользователя в ответе.
- **Reply-клавиатура и команды (`/start`, `/last`, `/stats`, `/undo`, `/export`, `/help`):** просмотр последних записей, общая статистика базы и топ-5 доменов, удаление своей ошибочной записи и выгрузка записей в UTF-8 BOM `.csv` с защитой от формул.
- **Inline-кнопки (`callback_query`):** мгновенное удаление строки (`del:<id>`) с проверкой владельца (`Chat ID`) и переходом в Google Таблицу.

---

## Стек и проверка качества

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Motion (`motion/react`), Recharts, NumberFlow, Lucide Icons, `pdfmake`.
- **Backend / Интеграции:** Next.js Route Handlers (Vercel), Telegram Bot API, Google Apps Script.
- **Тесты и аудит:** Vitest (`8/8` unit-тестов на математику расчёта штата и парсер/CSV бота), `tsc --noEmit`, `impeccable detect` (`WCAG AA` + `320px`).

### Локальный запуск

```bash
cp .env.example .env.local
npm install
npm run typecheck   # проверка типов TypeScript
npm test            # 8 unit-тестов (calculations + telegram-bot)
npm run build       # продакшен-сборка Next.js
npm run dev         # запуск на http://localhost:3000
```
