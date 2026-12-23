// Tailwind v4 через PostCSS.
// В Astro 6+ плагин @tailwindcss/vite падает на rolldown-vite (skills/astro-pagespeed.md),
// поэтому подключаем только PostCSS-плагин.
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
