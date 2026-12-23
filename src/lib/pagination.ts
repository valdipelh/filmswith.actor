/**
 * Утилиты для серверной пагинации.
 * Используются в Astro-страницах с getStaticPaths / page param.
 */

/** Элементов на странице в каталогах фильмов и сериалов. */
export const PER_PAGE = 48;

/** Элементов на странице в каталогах людей (актёры, режиссёры). */
export const PEOPLE_PER_PAGE = 60;

export interface PaginationParams {
  /** Текущая страница (1-based) */
  page: number;
  /** Всего элементов */
  total: number;
  /** Элементов на странице */
  perPage: number;
}

export interface PaginationResult {
  /** Номера страниц для отображения */
  pages: number[];
  /** Предыдущая страница или null */
  prev: number | null;
  /** Следующая страница или null */
  next: number | null;
  /** Всего страниц */
  totalPages: number;
}

/**
 * Вычисляет параметры пагинации.
 * Возвращает список номеров страниц для отображения (окно вокруг текущей).
 */
export function paginate({ page, total, perPage }: PaginationParams): PaginationResult {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  // Показываем окно из 5 страниц вокруг текущей + первая и последняя
  const windowSize = 2;
  let start = Math.max(1, currentPage - windowSize);
  let end = Math.min(totalPages, currentPage + windowSize);

  const pages = new Set<number>();
  pages.add(1);
  pages.add(totalPages);
  for (let i = start; i <= end; i++) {
    pages.add(i);
  }

  return {
    pages: [...pages].sort((a, b) => a - b),
    prev: currentPage > 1 ? currentPage - 1 : null,
    next: currentPage < totalPages ? currentPage + 1 : null,
    totalPages,
  };
}

/**
 * Разбивает массив на страницы.
 */
export function slicePage<T>(items: T[], page: number, perPage: number): T[] {
  const start = (page - 1) * perPage;
  return items.slice(start, start + perPage);
}