// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { satteri } from '@astrojs/markdown-satteri';
import { languages, routes } from './src/i18n/ui.ts';
import { labHeadings } from './src/lib/lab-headings.ts';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://datawithnela.com',
  // Every page is pre-rendered to static HTML at build time (see CLAUDE.md, section 3).
  output: 'static',
  // One canonical form for every URL, e.g. /pl/lab/ rather than /pl/lab.
  trailingSlash: 'always',
  i18n: {
    locales: ['pl', 'en'],
    defaultLocale: 'en',
    routing: {
      // Both languages live under a prefix: /pl/ and /en/.
      prefixDefaultLocale: true,
      // The root URL is handled by the Worker, which reads Accept-Language.
      redirectToDefaultLocale: false,
    },
  },
  integrations: [
    // sitemap-index.xml with the same hreflang codes as the pages (pl, en).
    sitemap({
      i18n: { defaultLocale: 'en', locales: { pl: 'pl', en: 'en' } },
      // The integration pairs pages by path, and some pages have a translated one.
      serialize(item) {
        const page = Object.values(routes).find((paths) =>
          languages.some((lang) => paths[lang] === new URL(item.url).pathname),
        );
        if (page) {
          item.links = languages.map((lang) => ({ lang, url: new URL(page[lang], item.url).href }));
        }
        return item;
      },
    }),
  ],
  markdown: {
    // ADRs and Lab articles are rendered inside the Lab pages, so their headings move down the outline.
    processor: satteri({ hastPlugins: [labHeadings()] }),
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
