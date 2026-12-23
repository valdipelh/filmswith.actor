// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Слияние дублей: старый slug → новый (см. mvp.md §5.3)
const redirects = JSON.parse(
  readFileSync(new URL('./src/data/redirects.json', import.meta.url), 'utf8'),
);

// filmswith.actor — портал об актёрах.
// Статическая генерация: нулевой JS, максимальный PageSpeed, тысячи SEO-страниц.
export default defineConfig({
  site: 'https://filmswith.actor',
  output: 'static',
  // Домен в HestiaCP отдаётся через nginx → Apache2 (proxy support),
  // а Apache разворачивает каталоги в слеш. Поэтому canonical и все ссылки
  // строим со слешем — иначе каждый переход даёт 301 (см. соседние проекты
  // filmomaxru.com и kinopubhd.com на этом же сервере).
  trailingSlash: 'always',

  integrations: [
    sitemap({
      // В sitemap попадают только индексируемые страницы.
      // 404 и служебные маршруты не индексируются.
      filter: (page) => !page.includes('/404'),
    }),
  ],

  build: {
    // Весь CSS инлайнится в <head> → 0 render-blocking запросов
    inlineStylesheets: 'always',
    format: 'directory',
  },

  compressHTML: true,

  vite: {
    build: {
      cssMinify: 'lightningcss',
    },
  },

  // Мгновенные переходы между страницами
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },

  // Слияние дублей: старый slug → новый (см. mvp.md §5.3)
  redirects: Object.fromEntries(
    Object.entries(redirects).filter(([from]) => !from.startsWith('_')),
  ),
});
