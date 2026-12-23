import { z } from 'zod';

/**
 * Схемы данных портала.
 *
 * Принцип: бит падает с понятной ошибкой, если данные не прошли валидацию.
 * Ничего не выдумывается — неизвестное остаётся null.
 */

/** Статус проверки записи. Публикуются только `verified` (mvp.md §9). */
export const VerificationSchema = z.enum(['verified', 'partial', 'needs_review', 'exclude']);
export type Verification = z.infer<typeof VerificationSchema>;

/** Пол человека. */
export const SexSchema = z.enum(['male', 'female', 'unknown']);
export type Sex = z.infer<typeof SexSchema>;

/** Тип произведения. */
export const TitleTypeSchema = z.enum(['film', 'series']);
export type TitleType = z.infer<typeof TitleTypeSchema>;

/** Откуда взят год произведения. */
export const YearSourceSchema = z.union([z.enum(['url', 'manual']), z.null()]);
export type YearSource = z.infer<typeof YearSourceSchema>;

/**
 * Связь человека с произведением.
 * Если произведения нет в каталоге sakh — `unlinked: true` и обязателен `titleName`.
 */
export const CreditSchema = z.object({
  kpId: z.string().min(1),
  /** Название произведения — обязательно, если unlinked */
  titleName: z.string().min(1).nullable().default(null),
  /** Имя персонажа, если подтверждено источником */
  character: z.string().min(1).nullable().default(null),
  /** Роль в производстве: «Актёр», «Актриса», «Режиссёр», «Сценарист» и т.д. */
  role: z.string().min(1).nullable().default(null),
  /** Ссылка на источник, подтверждающий участие */
  sourceUrl: z.url().nullable().default(null),
  /** true — произведения нет в каталоге, рендерится текстом без ссылки */
  unlinked: z.boolean().default(false),
});
export type Credit = z.infer<typeof CreditSchema>;

/** Источник данных о человеке. */
export const SourceSchema = z.object({
  url: z.url(),
  note: z.string().min(1).nullable().default(null),
});
export type Source = z.infer<typeof SourceSchema>;

/** Человек — один JSON-файл на человека: src/data/people/[slug].json */
export const PersonSchema = z.object({
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'slug: только латиница в нижнем регистре, цифры и дефисы'),
  name: z.string().min(2),
  /** Альтернативные варианты написания (транслитерация, сценический псевдоним) */
  nameAlt: z.array(z.string().min(1)).default([]),
  sex: SexSchema.default('unknown'),
  /** Дата рождения в формате YYYY-MM-DD, если подтверждена публичным источником */
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),
  birthPlace: z.string().min(1).nullable().default(null),
  bio: z.string().default(''),
  /** Редакционная оценка «новое имя». Не выводится автоматически из возраста. */
  emerging: z.boolean().default(false),
  /** Первая экранная роль, если установлена */
  firstRole: z.string().min(1).nullable().default(null),
  /** Год начала экранной карьеры */
  careerStart: z.number().int().min(1900).max(2100).nullable().default(null),
  /** URL фотографии персоны (основная) */
  photo: z.url().nullable().default(null),
  /** URL фотографии персоны (альтернативная/резервная) */
  photoAlt: z.url().nullable().default(null),
  credits: z.array(CreditSchema).default([]),
  sources: z.array(SourceSchema).default([]),
  verification: VerificationSchema.default('needs_review'),
  addedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type Person = z.infer<typeof PersonSchema>;

/** Произведение — генерируется скриптом sync-titles: src/data/titles/[kpId].json */
export const TitleSchema = z.object({
  kpId: z.string().min(1),
  type: TitleTypeSchema,
  /** Оригинальное название */
  title: z.string().min(1),
  /** Русское (локализованное) название */
  titleRu: z.string().min(1).nullable().default(null),
  /** Год выпуска. null, если год не удалось подтвердить (у сериалов sakh его нет). */
  year: z.number().int().min(1888).max(2100).nullable().default(null),
  yearSource: YearSourceSchema.default(null),
  /** Источник, подтверждающий год (если год проставлен вручную) */
  yearSourceUrl: z.url().nullable().default(null),
  /** Постер (CDN stvcdn.org) */
  poster: z.url().nullable().default(null),
  description: z.string().default(''),
  kpRating: z.number().min(0).max(10).nullable().default(null),
  imdbRating: z.number().min(0).max(10).nullable().default(null),
  /** Идентификаторы внешних каталогов */
  tmdbId: z.string().min(1).nullable().default(null),
  imdbId: z.string().min(1).nullable().default(null),
  /** Путь в каталоге sakh, напр. /show/cikady/ */
  sakhUrl: z.string().min(1).nullable().default(null),
  /** Страница на Кинопоиске */
  sourceUrl: z.url().nullable().default(null),
  syncedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Жанры произведения (из API sakh.tv) */
  genres: z.array(z.string()).default([]),
  /** Страны производства (из API sakh.tv) */
  countries: z.array(z.string()).default([]),
  /** Длительность в минутах (для фильмов) или средняя длительность эпизода (для сериалов) */
  runtime: z.number().int().positive().nullable().default(null),
  /** URL фона/backdrop для страницы произведения */
  backdrop: z.url().nullable().default(null),
  /** URL трейлера (YouTube) */
  trailerUrl: z.url().nullable().default(null),
  /** Возрастное ограничение (0, 6, 12, 16, 18) */
  ageLimit: z.number().int().nonnegative().nullable().default(null),
  /** Участники производства (режиссёры, сценаристы и т.д.) */
  crew: z.array(z.object({
    name: z.string().min(1),
    role: z.string().min(1),
    photo: z.url().nullable().default(null),
    kpId: z.string().min(1).nullable().default(null),
  })).default([]),
});
export type Title = z.infer<typeof TitleSchema>;

/** Зарезервированные slug в корневом namespace (профили актёров живут в корне). */
export const RESERVED_SLUGS = [
  'actors',
  'films',
  'series',
  'search',
  'about',
  'collection',
  'collections',
  'career',
  'careers',
  'character',
  'characters',
  'page',
  'api',
  'admin',
  'sitemap',
  'robots',
  '404',
  'favicon',
  'tags',
  'tag',
] as const;

/** URL-структура: профиль актёра в корне домена — filmswith.actor/makar-hlebnikov */
export const RESERVED_TITLE_PREFIXES = ['films', 'series'] as const;
