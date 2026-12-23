/**
 * Транслитерация кириллицы в латиницу для slug'ов.
 * Основа — практический набор Яндекс.Translate/common translit,
 * с нормализацией ё/й и дефисов.
 */

const MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  // украинский/белорусский — встречаются в именах
  і: 'i', ї: 'yi', є: 'ye', ґ: 'g', ў: 'u',
};

/** Символы, которые заменяем на дефис перед транслитерацией. */
const SEPARATORS = /[\s ]+/g;

/** Схлопываем повторяющиеся дефисы и убираем края. */
function tidy(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

/**
 * Транслитерирует строку в slug.
 * «Макар Хлебников» → «makar-hlebnikov»
 * «Александр Присмотров-Белов» → «aleksandr-prismotrov-belov»
 */
export function translit(input: string): string {
  const lower = input.toLowerCase();
  let out = '';
  for (const char of lower) {
    if (char in MAP) {
      out += MAP[char];
    } else if (/[a-z0-9]/.test(char)) {
      out += char;
    } else if (char === '-' || char === '—' || char === '–') {
      out += '-';
    } else if (char === '.' || char === ',' || char === ':' || char === ';') {
      // точка в названии — часть слова («Слово пацана. Кровь на асфальте»)
      out += ' ';
    } else {
      out += ' ';
    }
  }
  return tidy(out.replace(SEPARATORS, ' ').replace(/ /g, '-'));
}

/**
 * Slug человека: транслит имени, при коллизии — суффикс -2, -3…
 */
export function personSlug(name: string, taken?: Set<string>): string {
  const base = translit(name) || 'unknown';
  if (!taken) return base;
  let slug = base;
  let n = 2;
  while (taken.has(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  return slug;
}

/**
 * Slug произведения: транслит русского названия (fallback — оригинального).
 * Коллизии разрешаются суффиксом -2, -3…
 */
export function titleSlug(titleRu: string | null, title: string, taken?: Set<string>): string {
  const base = translit(titleRu || '') || translit(title) || 'title';
  if (!taken) return base;
  let slug = base;
  let n = 2;
  while (taken.has(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  return slug;
}
