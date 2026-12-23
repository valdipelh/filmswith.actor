import { parsePeople, parseTitles } from './parse.ts';
import { titleSlug, translit } from './slugify.ts';
import type { Credit, Person, Title } from './schemas.ts';

/** Slug для имени человека (режиссёра/актёра) на основе транслита. */
function makeSlug(name: string): string {
  return translit(name.trim()) || 'unknown';
}

/**
 * Загрузка данных на бите + производные индексы.
 *
 * Данные лежат в src/data:
 *  - people/[slug].json — ручное редактирование (факты, статус проверки);
 *  - titles/[kpId].json — генерируется scripts/sync-titles.ts из CATALOG_API_URL.
 *
 * Всё считается на бите, ничего не дублируется в хранилище.
 */

/** Публиковать записи со статусом partial/needs_review (только локально). */
const INCLUDE_UNVERIFIED = import.meta.env.INCLUDE_UNVERIFIED === '1';

const personFiles = import.meta.glob('../data/people/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>;
const titleFiles = import.meta.glob('../data/titles/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>;

const peopleResult = parsePeople(
  Object.entries(personFiles).map(([path, raw]) => ({ file: path.replace('../data/', ''), raw })),
);
const titlesResult = parseTitles(
  Object.entries(titleFiles).map(([path, raw]) => ({ file: path.replace('../data/', ''), raw })),
);

if (peopleResult.issues.length) {
  throw new Error(
    `Ошибки в данных людей:\n${peopleResult.issues.map((i) => `  ${i.file} → ${i.path}: ${i.message}`).join('\n')}`,
  );
}
if (titlesResult.issues.length) {
  throw new Error(
    `Ошибки в данных произведений:\n${titlesResult.issues.map((i) => `  ${i.file} → ${i.path}: ${i.message}`).join('\n')}`,
  );
}

/** Все записи о людях (включая неопубликованные). */
export const allPeople: Person[] = peopleResult.data;

/** Публикуемые люди: только verified (mvp.md §9). */
export const people: Person[] = allPeople
  .filter((person) => person.verification === 'verified' || INCLUDE_UNVERIFIED)
  .filter((person) => person.verification !== 'exclude')
  .sort((a, b) => a.name.localeCompare(b.name, 'ru'));

/** Все произведения из каталога. */
export const allTitles: Title[] = titlesResult.data;

/** Произведения, к которым привязан хотя бы один опубликованный актёр. */
export const titles: Title[] = allTitles;

export const titleByKpId: Map<string, Title> = new Map(allTitles.map((title) => [title.kpId, title]));

/** Произведения, к которым привязан хотя бы один опубликованный актёр. */
export const linkedTitles: Title[] = [];

/** Человек по slug. */
export const personBySlug: Map<string, Person> = new Map(people.map((person) => [person.slug, person]));

/** Обратный индекс: kpId → список кредитов опубликованных актёров. */
export const creditsByKpId: Map<string, Array<{ person: Person; credit: Credit }>> = new Map();
for (const person of people) {
  for (const credit of person.credits) {
    if (credit.unlinked) continue;
    const list = creditsByKpId.get(credit.kpId) ?? [];
    list.push({ person, credit });
    creditsByKpId.set(credit.kpId, list);
  }
}

// Заполняем после построения обратного индекса
for (const title of titles) {
  if ((creditsByKpId.get(title.kpId) ?? []).length > 0) linkedTitles.push(title);
}

/** Slug профиля по kpId. */
export const personSlugByKpId: Map<string, string> = new Map();
for (const [kpId, list] of creditsByKpId) {
  if (list.length) personSlugByKpId.set(kpId, list[0].person.slug);
}

/** Slug страницы произведения. */
export const titleSlugByKpId: Map<string, string> = (() => {
  const taken = new Set<string>();
  const map = new Map<string, string>();
  const sorted = [...allTitles].sort((a, b) => {
    const aKey = a.titleRu || a.title;
    const bKey = b.titleRu || b.title;
    return aKey.localeCompare(bKey, 'ru');
  });
  for (const title of sorted) {
    const slug = titleSlug(title.titleRu, title.title, taken);
    taken.add(slug);
    map.set(title.kpId, slug);
  }
  return map;
})();

/** Получить slug тайтла по kpId из глобальной мапы. */
function getTitleSlug(kpId: string | null): string | undefined {
  if (!kpId) return undefined;
  return titleSlugByKpId.get(kpId);
}

/** URL страницы произведения. */
export function titleUrl(kpId: string): string {
  const title = titleByKpId.get(kpId);
  const slug = titleSlugByKpId.get(kpId);
  if (!title || !slug) return '/';
  return title.type === 'series' ? `/series/${slug}/` : `/films/${slug}/`;
}

/** URL профиля человека. */
export function personUrl(slug: string): string {
  return `/${slug}/`;
}

/** Фамилия — последнее слово имени (русский порядок «Имя Фамилия»). */
export function surname(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? '';
}

/** Первая буква фамилии (верхний регистр) — для алфавитного указателя. */
export function surnameLetter(name: string): string {
  const letter = surname(name).charAt(0).toUpperCase();
  return /[А-ЯЁ]/.test(letter) ? letter : '#';
}

/** Алфавитный указатель: буква → отсортированные люди. */
export const alphabetIndex: Map<string, Person[]> = (() => {
  const map = new Map<string, Person[]>();
  for (const person of people) {
    const letter = surnameLetter(person.name);
    const list = map.get(letter) ?? [];
    list.push(person);
    map.set(letter, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => surname(a.name).localeCompare(surname(b.name), 'ru'));
  }
  return map;
})();

/** Буквы, для которых есть люди (для ленты алфавита). */
export const alphabetLetters: string[] = [...alphabetIndex.keys()].sort((a, b) => a.localeCompare(b, 'ru'));

/**
 * «Часто снимается с» — пары актёров с двумя и более общими произведениями.
 */
export const coActors: Map<string, Array<{ person: Person; shared: number }>> = (() => {
  const map = new Map<string, Array<{ person: Person; shared: number }>>();
  const shared = new Map<string, Map<string, number>>();

  for (const [kpId, list] of creditsByKpId) {
    for (const a of list) {
      for (const b of list) {
        if (a.person.slug === b.person.slug) continue;
        const key = a.person.slug;
        const inner = shared.get(key) ?? new Map<string, number>();
        inner.set(b.person.slug, (inner.get(b.person.slug) ?? 0) + 1);
        shared.set(key, inner);
      }
    }
    void kpId;
  }

  for (const [slug, inner] of shared) {
    const partners = [...inner.entries()]
      .filter(([, count]) => count >= 2)
      .map(([partnerSlug, count]) => ({ person: personBySlug.get(partnerSlug)!, shared: count }))
      .filter((entry) => Boolean(entry.person))
      .sort((a, b) => b.shared - a.shared || a.person.name.localeCompare(b.person.name, 'ru'));
    if (partners.length) map.set(slug, partners);
  }

  return map;
})();

/** Фильмография человека, обогащённая данными произведения и отсортированная по году. */
export interface FilmographyEntry {
  credit: Credit;
  title: Title | null;
  url: string | null;
  year: number | null;
  type: 'film' | 'series' | null;
  titleName: string;
}

export function filmography(person: Person): FilmographyEntry[] {
  return person.credits
    .map((credit) => {
      const title = credit.unlinked ? null : (titleByKpId.get(credit.kpId) ?? null);
      return {
        credit,
        title,
        url: title ? titleUrl(title.kpId) : null,
        year: title?.year ?? null,
        type: title?.type ?? null,
        titleName: title?.titleRu || title?.title || credit.titleName || '',
      };
    })
    .sort((a, b) => {
      if (a.year && b.year && a.year !== b.year) return b.year - a.year;
      if (a.year && !b.year) return -1;
      if (!a.year && b.year) return 1;
      return a.titleName.localeCompare(b.titleName, 'ru');
    });
}

/** Год начала карьеры — из данных или из самой ранней работы. */
export function careerStart(person: Person): number | null {
  if (person.careerStart) return person.careerStart;
  const years = filmography(person)
    .map((entry) => entry.year)
    .filter((year): year is number => typeof year === 'number');
  return years.length ? Math.min(...years) : null;
}

/** Новые профили — по дате добавления. */
export function newestPeople(limit = 12): Person[] {
  return [...people]
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.name.localeCompare(b.name, 'ru'))
    .slice(0, limit);
}

/** Молодые («новые имена») — редакционная отметка emerging. */
export function emergingPeople(limit = 12): Person[] {
  return people.filter((person) => person.emerging).slice(0, limit);
}

/** Новые произведения в каталоге — по дате синка, затем по году. */
export function newestTitles(limit = 12): Title[] {
  return [...linkedTitles]
    .sort((a, b) => {
      const aKey = `${a.syncedAt}-${a.year ?? 0}`;
      const bKey = `${b.syncedAt}-${b.year ?? 0}`;
      return bKey.localeCompare(aKey);
    })
    .slice(0, limit);
}

/**
 * Режиссёры, собранные из поля crew всех тайтлов.
 * Один человек может встречаться в нескольких тайтлах.
 */
export interface DirectorTitleRef {
  slug: string;
  title: string;
  year: number | null;
  type: 'film' | 'series';
  poster: string | null;
}

export interface DirectorEntry {
  name: string;
  slug: string;
  kpId: string | null;
  photo: string | null;
  works: number;
  titles: DirectorTitleRef[];
}

export const directors: DirectorEntry[] = (() => {
  const map = new Map<string, DirectorEntry>();
  const takenSlugs = new Set<string>();
  for (const title of allTitles) {
    if (!title.crew) continue;
    for (const member of title.crew) {
      const role = member.role.toLowerCase();
      if (role !== 'режиссеры' && role !== 'режиссёр' && role !== 'director') continue;
      const key = member.kpId || member.name;
      if (!key) continue;
      const ref: DirectorTitleRef = {
        slug: getTitleSlug(title.kpId) ?? '',
        title: title.title,
        year: title.year ?? null,
        type: title.type === 'series' ? 'series' : 'film',
        poster: title.poster ?? null,
      };
      const existing = map.get(key);
      if (existing) {
        existing.works += 1;
        existing.titles.push(ref);
      } else {
        let slug = makeSlug(member.name);
        let n = 2;
        while (takenSlugs.has(slug)) {
          slug = `${makeSlug(member.name)}-${n}`;
          n += 1;
        }
        takenSlugs.add(slug);
        map.set(key, {
          name: member.name,
          slug,
          kpId: member.kpId,
          photo: member.photo,
          works: 1,
          titles: [ref],
        });
      }
    }
  }
  // Сортируем работы по году (новые сначала)
  for (const entry of map.values()) {
    entry.titles.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
})();

/**
 * Полный каталог актёров, собранный из поля crew всех тайтлов (состав каталога sakh.tv).
 * В отличие от курируемых профилей `people`, у большинства нет отдельной страницы.
 */
export interface CatalogActorEntry {
  name: string;
  kpId: string | null;
  photo: string | null;
  works: number;
  /** Профиль на сайте, если актёр есть среди курируемых (совпадение по имени) */
  profileSlug: string | null;
}

/** Нормализация имени для сопоставления каталога с курируемыми профилями. */
function normalizePersonName(value: string): string {
  return value.toLowerCase().replace(/[-–—]/g, ' ').replace(/\s+/g, ' ').trim();
}

export const catalogActors: CatalogActorEntry[] = (() => {
  const profileByName = new Map(people.map((p) => [normalizePersonName(p.name), p.slug]));
  const map = new Map<string, CatalogActorEntry>();
  for (const title of allTitles) {
    if (!title.crew) continue;
    for (const member of title.crew) {
      const role = member.role.toLowerCase();
      if (role !== 'актеры' && role !== 'актрисы' && role !== 'actor') continue;
      const key = member.kpId || member.name;
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.works += 1;
      } else {
        map.set(key, {
          name: member.name,
          kpId: member.kpId,
          photo: member.photo,
          works: 1,
          profileSlug: profileByName.get(normalizePersonName(member.name)) ?? null,
        });
      }
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
})();

/**
 * Алфавитные срезы полного каталога актёров.
 * Код среза — латиница (транслит буквы), чтобы URL были ASCII:
 * /actors/catalog/a/, /actors/catalog/zh/, … ; прочие символы → /actors/catalog/other/.
 */
export interface CatalogActorSlice {
  code: string;
  /** Буквы, сведённые в срез (Е/Ё/Э → e и т.п.) */
  letters: string[];
  list: CatalogActorEntry[];
}

export const catalogActorsSlices: CatalogActorSlice[] = (() => {
  const buckets = new Map<string, { letters: Set<string>; list: CatalogActorEntry[] }>();
  for (const actor of catalogActors) {
    const letter = surnameLetter(actor.name);
    const code = letter === '#' ? 'other' : (translit(letter) || 'other');
    const bucket = buckets.get(code) ?? { letters: new Set<string>(), list: [] };
    bucket.letters.add(letter);
    bucket.list.push(actor);
    buckets.set(code, bucket);
  }
  return [...buckets.entries()]
    .map(([code, bucket]) => ({
      code,
      letters: [...bucket.letters].sort((a, b) => a.localeCompare(b, 'ru')),
      list: bucket.list,
    }))
    .sort((a, b) => {
      if (a.code === 'other') return 1;
      if (b.code === 'other') return -1;
      return a.code.localeCompare(b.code, 'en');
    });
})();
