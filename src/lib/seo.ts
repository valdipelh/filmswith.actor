import type { Person, Title } from './schemas.ts';
import { ageAt, instrumentalCase, plural, truncate, worksLabel } from './format.ts';

export const SITE_NAME = 'filmswith.actor';
export const SITE_URL = 'https://filmswith.actor';

/**
 * Канонический адрес страницы.
 * Домен отдаётся со слешем (Apache разворачивает каталоги), поэтому
 * canonical, sitemap и внутренние ссылки должны совпадать с фактическим URL.
 */
export function canonicalUrl(path: string): string {
  if (!path || path === '/') return SITE_URL;
  const withSlash = path.endsWith('/') ? path : `${path}/`;
  return new URL(withSlash, SITE_URL).toString();
}

/** Title страницы: «Фильмы и сериалы с Имя Фамилия — фильмография | filmswith.actor» */
export function personTitle(person: Person, works: number): string {
  if (works === 0) return `${person.name} — фильмография | ${SITE_NAME}`;
  return `Фильмы и сериалы с ${instrumentalCase(person.name)} — фильмография | ${SITE_NAME}`;
}

/** Description профиля: имя, число работ, самые известные названия. */
export function personDescription(person: Person, titles: string[]): string {
  const parts: string[] = [];
  if (titles.length) {
    parts.push(`Фильмография ${person.name}: ${worksLabel(titles.length)}`);
  } else {
    parts.push(`${person.name} — фильмография и список фильмов и сериалов`);
  }
  if (titles.length) {
    parts.push(`«${titles.slice(0, 3).join('», «')}»`);
  }
  return truncate(`${parts.join(' — ')}.`, 300);
}

/** Title страницы произведения. */
export function titleTitle(title: Title): string {
  const name = title.titleRu || title.title;
  const year = title.year ? ` (${title.year})` : '';
  return `${name}${year} — актёрский состав | ${SITE_NAME}`;
}

/** Description страницы произведения. */
export function titleDescription(title: Title, actorNames: string[]): string {
  const name = title.titleRu || title.title;
  const type = title.type === 'series' ? 'сериале' : 'фильме';
  const parts: string[] = [];
  if (title.year) parts.push(`${title.titleRu || title.title} (${title.year})`);
  else parts.push(name);
  if (actorNames.length) {
    parts.push(`В ${type} «${name}» снимаются ${actorNames.slice(0, 5).join(', ')}`);
    if (actorNames.length > 5) parts.push(`и ещё ${actorNames.length - 5}`);
  } else {
    parts.push(`Состав и роли в ${type} «${name}»`);
  }
  if (title.kpRating) parts.push(`Рейтинг Кинопоиска ${title.kpRating}`);
  return truncate(`${parts.join('. ')}.`, 300);
}

/** Возраст для блока фактов. */
export function personAge(person: Person): number | null {
  return ageAt(person.birthDate);
}

/** «12 фильмов и сериалов» */
export function worksCountLabel(count: number): string {
  return `${count} ${plural(count, ['фильм и сериал', 'фильма и сериала', 'фильмов и сериалов'])}`;
}
