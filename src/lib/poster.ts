/**
 * Постеры приходят с CDN stvcdn.org с разных edge-хостов.
 * Домен выбирается в одном месте — смена CDN не должна трогать разметку.
 *
 * Источник: prmt/sakh-api.md
 *  - ext-edge1-spb1.stvcdn.org — Россия
 *  - ext-edge1-eu1.stvcdn.org  — остальной мир
 */

const CDN_HOSTS = /^(ext-edge\d+-(?:spb\d+|eu\d+))\.stvcdn\.org$/i;

export const POSTER_HOST_RU = 'ext-edge1-spb1.stvcdn.org';
export const POSTER_HOST_EU = 'ext-edge1-eu1.stvcdn.org';

export type PosterRegion = 'ru' | 'eu';

/**
 * Приводит URL постера к нужному региону.
 * Если хост не stvcdn.org — возвращает исходный URL без изменений.
 */
export function posterUrl(url: string | null | undefined, region: PosterRegion = 'ru'): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!CDN_HOSTS.test(parsed.hostname)) return parsed.toString();
    parsed.hostname = region === 'ru' ? POSTER_HOST_RU : POSTER_HOST_EU;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Отдельный хост CDN — для preconnect. */
export function posterHost(region: PosterRegion = 'ru'): string {
  return region === 'ru' ? POSTER_HOST_RU : POSTER_HOST_EU;
}
