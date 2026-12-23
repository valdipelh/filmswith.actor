<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=180&color=0:1e1b4b,50:4c1d95,100:be185d&text=filmswith.actor&fontSize=52&fontColor=ffffff&fontAlignY=36&desc=Фильмы%20и%20сериалы%20с%20актёрами&descSize=18&descAlignY=58&descColor=e9d5ff&animation=fadeIn" alt="filmswith.actor" width="100%" />

# 🎬 Портал об актёрах

[![Astro](https://img.shields.io/badge/Astro-7.x-BC52EE?logo=astro&logoColor=white&labelColor=1e1b4b)](https://astro.build)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-06B6D4?logo=tailwindcss&logoColor=white&labelColor=1e1b4b)](https://tailwindcss.com)
[![Node](https://img.shields.io/badge/Node-22.12%2B-339933?logo=nodedotjs&logoColor=white&labelColor=1e1b4b)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white&labelColor=1e1b4b)](https://www.typescriptlang.org)
[![Zod](https://img.shields.io/badge/Zod-4.x-3068B7?logo=zod&logoColor=white&labelColor=1e1b4b)](https://zod.dev)
[![Статическая генерация](<https://img.shields.io/badge/output-static%20(SSG)-8B5CF6?labelColor=1e1b4b>)](https://docs.astro.build/en/basics/generating-static-sites/)

**2 500+ произведений · 55 профилей актёров · 0 КБ клиентского JS**

</div>

---

## 💡 Идея

Портал «**Фильмы и сериалы с [Имя]**» — SEO-страницы с фильмографией по годам, ролями и персонажами.

> [!TIP]
> Главная особенность — начинаем **не со звёзд**, а с молодых и малоизвестных артистов,
> которых зритель недавно увидел в сериале и хочет найти по имени.

Всё строится как **чистая статика**: Astro собирает тысячи HTML-страниц из локальных JSON-данных,
CSS инлайнится в `<head>`, переходы предзагружаются на лету. Итог — максимальный PageSpeed
без единого байта клиентского JavaScript.

---

## 🏗 Архитектура

Сайт — это конвейер «данные → верификация → статическая сборка → rsync на сервер»:

```mermaid
flowchart LR
    subgraph S["🌐 Источники"]
        API["CATALOG_API_URL<br/>каталог произведений<br/>обновляется раз в сутки"]
        CAST["afisha.ru · etokino.ru<br/>kino.mail.ru · epscape.com<br/>составы и роли"]
        ED["Редакционные списки<br/>статусы verified"]
    end

    subgraph P["⚙️ Пайплайн данных (scripts/)"]
        SYNC["data:sync<br/>sync-titles.ts"] --> LINT["data:lint<br/>data-lint.ts"]
        CASTQ["data:cast<br/>fetch-cast.ts"] --> LINT
        LINT --> DATA["src/data/<br/>titles · cast · people"]
    end

    subgraph A["🚀 Сборка Astro 7"]
        LOAD["lib/load.ts<br/>индексы + zod-валидация"] --> GEN["SSG<br/>~2 500 страниц"]
        GEN --> OPT["inline CSS · compressHTML<br/>lightningcss · prefetch"]
    end

    S --> P
    DATA --> LOAD
    OPT --> D["📦 dist/"]
    D -->|"rsync over SSH"| H["🖥 HestiaCP<br/>nginx → Apache"]
    H --> U["👤 Пользователь"]
```

**Слой валидации** — данные не доверяются на слово: каждая JSON-карточка проходит через
zod-схемы (`lib/schemas.ts`), битая запись роняет сборку до выезда на продакшн.

---

## 🔄 Пайплайн данных

```mermaid
flowchart TD
    A["📦 SAKH_CACHE_HASH<br/>дневной архив каталога"] --> B["npm run data:sync<br/>≈2 500 карточек titles/*.json"]
    B --> C["npm run data:cast<br/>роли и персонажи → cast/*.json"]
    C --> D["npm run data:year<br/>ручное подтверждение года"]
    D --> E["npm run data:people-photos<br/>фото профилей"]
    E --> F{"npm run data:lint<br/>gate перед сборкой"}
    F -->|✓ ok| G["npm run build"]
    F -->|✗ ошибки| H["🛑 сборка заблокирована"]
    G --> I["verified → публикуется<br/>needs_review → только локально"]

    style A fill:#1e1b4b,color:#e9d5ff
    style F fill:#be185d,color:#ffffff
    style I fill:#14532d,color:#dcfce7
    style H fill:#7f1d1d,color:#fecaca
```

**Каждая роль несёт ссылку на источник** — она сохраняется в JSON и видна посетителю в профиле.
Статус верификации приходит из редакционных списков: работа подтверждена источником → `verified`.

---

## 🗺 Карта страниц

```mermaid
flowchart TD
    R["/"] --> ACT["/actors/ · /actors/page/N/<br/>каталог: алфавит, пагинация"]
    R --> FIL["/films/ · /films/page/N/<br/>каталог фильмов"]
    R --> SER["/series/ · /series/page/N/<br/>каталог сериалов"]
    R --> DIR["/directors/ · /directors/slug/<br/>страницы режиссёров"]
    R --> AB["/about"]
    ACT --> P["/<slug>/<br/>профиль актёра — в корне домена<br/>фильмография по годам и ролям"]
    FIL --> T["/films/slug/ и /series/slug/<br/>страница проекта"]
    P --> T

    style R fill:#4c1d95,color:#ffffff
    style P fill:#be185d,color:#ffffff
```

> [!NOTE]
> Профиль актёра живёт в корне домена (`/ivanov-ivan/`), а не в подпапке — короткий URL
> для SEO. Все адреса каноничные, со слешем (`trailingSlash: 'always'`): домен в HestiaCP
> отдаётся через nginx → Apache2, который разворачивает каталоги в слеш.

---

## 🛠 Стек и почему он

| Технология              | Роль              | Почему именно она                                                          |
| ----------------------- | ----------------- | -------------------------------------------------------------------------- |
| **Astro 7**             | SSG-движок        | Ноль клиентского JS, тысячи страниц из JSON, built-in sitemap и prefetch   |
| **Tailwind 4**          | Стилизация        | Утилитарные классы, минификация `lightningcss`, CSS инлайнится в HTML      |
| **Zod 4**               | Валидация данных  | Каждая JSON-карточка проверяется по схеме на этапе сборки                  |
| **tsx**                 | Скрипты пайплайна | TypeScript для data-скриптов без этапа компиляции                          |
| **Manrope + Unbounded** | Шрифты            | Вариативные, подключаются через `@fontsource-variable` — локально, без CDN |

Плюс мелочи, дающие PageSpeed: `compressHTML`, инлайн всех стилей (`0 render-blocking
запросов`), предзагрузка ссылок по стратегии `viewport`, отдача статики с
`Cache-Control: immutable` для хэшированных ассетов.

---

## 🚀 Быстрый старт

```bash
git clone <repo> && cd filmswith.actor
npm install
cp .env.example .env          # вписать актуальный SAKH_CACHE_HASH
npm run data:sync             # карточки произведений из CATALOG_API_URL
npm run data:cast             # составы и роли → профили людей
npm run dev                   # http://localhost:4321
```

Публикуются только записи со статусом `verified`. Остальные видны локально:

```bash
INCLUDE_UNVERIFIED=1 npm run dev
```

### 🔑 Переменные окружения

| Переменная           | Обязательна | Описание                                                        |
| -------------------- | ----------- | --------------------------------------------------------------- |
| `SAKH_CACHE_HASH`    | ✅          | Хэш дневного архива каталога sakh.tv                            |
| `PUBLIC_SITE_URL`    | ✅          | Канонический домен для sitemap (`https://filmswith.actor`)      |
| `API_BASE_URL`       | ✅          | Базовый URL API (`CATALOG_API_URL`)                         |
| `DEVICE_TOKEN`       | —           | Токен устройства API, UUID v4 — только для обогащения через API |
| `APP_ID`             | —           | ID приложения для тикетов (5 — Android TV)                      |
| `INCLUDE_UNVERIFIED` | —           | `1` — показывать partial/needs_review локально                  |

---

## 📜 Команды

| Команда                      | Что делает                                     |
| ---------------------------- | ---------------------------------------------- |
| `npm run dev`                | Дев-сервер Astro                               |
| `npm run build`              | **data:lint + astro build** — сборка в `dist/` |
| `npm run check`              | Проверка типов Astro                           |
| `npm run data:sync`          | Импорт ≈2 500 произведений из CATALOG_API_URL      |
| `npm run data:cast`          | Сбор составов и ролей → профили людей          |
| `npm run data:lint`          | Проверка данных, гейт перед сборкой            |
| `npm run data:year`          | Ручное подтверждение года выпуска              |
| `npm run data:people-photos` | Загрузка фото в профили                        |

---

## 📂 Структура проекта

```
filmswith.actor/
├── src/
│   ├── components/        Header, Footer, ActorCard, TitleCard, Poster,
│   │                      TitlePage, AlphabetNav, Pagination, SakhtvPromo
│   ├── layouts/
│   │   └── BaseLayout.astro     SEO-минимум, JSON-LD, skip-link
│   ├── lib/               schemas (zod) · load (индексы) · parse · slugify
│   │                      poster · format · seo · pagination
│   ├── pages/
│   │   ├── index.astro          главная
│   │   ├── [slug].astro         профиль актёра (корень домена)
│   │   ├── actors/ films/ series/ directors/   каталоги с пагинацией
│   │   ├── about.astro · 404.astro
│   │   └── …
│   ├── data/
│   │   ├── titles/        2 492 карточки произведений [kpId].json
│   │   ├── cast/          снимки составов [kpId].json
│   │   ├── people/        55 профилей актёров [slug].json
│   │   └── redirects.json слияние дублей: старый slug → новый
│   └── styles/global.css
├── nginx/                 конфиг: кэш-заголовки, gzip, 404
├── Dockerfile · docker-compose.yml
├── astro.config.mjs       static output, sitemap, prefetch, redirects
└── .env.example           шаблон переменных окружения
```

<details>
<summary><b>🔬 Формат карточки произведения</b> (нажми, чтобы раскрыть)</summary>

```jsonc
// src/data/titles/260259.json
{
  "kpId": "260259",
  "type": "film", // film | series
  "title": "Як козаки у хокей грали",
  "titleRu": "Как казаки в хоккей играли",
  "year": 1995,
  "yearSource": "url", // откуда подтверждён год
  "yearSourceUrl": null,
  "poster": "https://…webp",
  "description": "Канадская хоккейная команда…",
}
```

Схема описана в `src/lib/schemas.ts` (zod) — сборка падает при расхождении.
</details>

---

## ✅ Статусы верификации

|      Статус       | Значение                                            |   Видимость    |
| :---------------: | --------------------------------------------------- | :------------: |
|   🟢 `verified`   | Имя, возраст и фильмография подтверждены источником | 🌐 публикуется |
|   🟡 `partial`    | Предварительные сведения, проверка не завершена     |  💻 локально*  |
| 🟠 `needs_review` | Требуется дополнительное исследование               |  💻 локально*  |
|   🔴 `exclude`    | Не соответствует критериям включения                |    🚫 нигде    |

<sub>* — при `INCLUDE_UNVERIFIED=1`</sub>

### Критерии включения актёров

- Российские актёры и актрисы, **возраст до 35 лет**;
- есть опыт съёмок в кино или сериалах;
- предпочтение малоизвестным артистам, исполнителям второго плана и тем, кто только набирает популярность.

> [!WARNING]
> Включение в список не означает, что все критерии уже подтверждены — перед публикацией
> каждая запись проверяется вручную.

---

## 📡 Источники данных

| Источник                                             | Что берём                                                 | Особенности                                                         |
| ---------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------- |
| **CATALOG_API_URL**                                      | Названия, постеры, описания, рейтинги, `kp_id`, `tmdb_id` | Каталог обновляется раз в сутки (дневной архив + `SAKH_CACHE_HASH`) |
| **afisha.ru, etokino.ru, kino.mail.ru, epscape.com** | Составы: роли и персонажи                                 | Ссылка на источник сохраняется у каждой роли и видна в профиле      |
| **Редакционные списки**                              | Статусы верификации                                       | Подтверждено источником → `verified`                                |

---

## 🚢 Деплой

Сборка и заливка на сервер — rsync по SSH в `public_html` домена HestiaCP:

```bash
bash deploy.sh                # проверка данных + сборка + rsync на сервер
SKIP_BUILD=1 bash deploy.sh   # залить готовый dist/ без пересборки
DRY_RUN=1 bash deploy.sh      # пробный запуск: показать изменения, ничего не писать
PORT=2222 bash deploy.sh      # нестандартный SSH-порт
```

> [!IMPORTANT]
> Деплой-скрипт содержит адрес сервера и SSH-данные, поэтому **не хранится в git** —
> только локально. Он переопределяется переменными `REMOTE_USER`, `REMOTE_HOST`,
> `REMOTE_PATH` через окружение.

**Что происходит при деплое:**

```mermaid
flowchart LR
    A["data:lint ✓"] --> B["astro build"] --> C["rsync -avz --delete<br/>в public_html"] --> D["curl-проверки:<br/>200 на / · /actors · /films ·<br/>/series · robots · sitemap<br/>301 без слеша"]
```

После заливки скрипт сам проверяет HTTP-коды канонических страниц и редирект «адрес без слеша».
Конфиг nginx (`nginx/default.conf`) отдаёт статику с раздельным кэшированием: `/_astro/` —
навсегда (`immutable`), постеры и шрифты — 7 дней, HTML и sitemap — всегда свежие (`no-cache`).

---

## 🧪 Контроль качества

- **data:lint** — валидация всех JSON-карточек, запускается автоматически перед каждой сборкой;
- **astro check** — проверка типов `.astro`-компонентов;
- **zod-схемы** — битая запись в `src/data/` роняет сборку, а не выезжает на продакшн;
- **curl-проверки деплоя** — после заливки проверяются 200/301 на ключевых URL;
- **redirects.json** — при слиянии дублей старые slug остаются рабочими через редиректы Astro.

---

## 🔗 Связанные проекты

- **CATALOG_API_URL** — открытый каталог произведений (дневной архив кэша).
- Соседние проекты на этом же сервере: `filmomaxru.com`, `kinopubhd.com`.

---

<div align="center">

**MVP собран, работает статически.**
Astro 7 + Tailwind 4 · данные из открытого каталога CATALOG_API_URL и публичных страниц составов

<img src="https://capsule-render.vercel.app/api?type=waving&height=100&color=0:be185d,50:4c1d95,100:1e1b4b&section=footer" width="100%" />

</div>
