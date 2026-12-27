// @ts-check
import site from './astro.config.mjs';

/**
 * Builds the CV documents that scripts/generate-pdf.ts prints (ADR-0015). It is the
 * site's own configuration plus one page the site does not have, written to a
 * separate folder, so a CV document is never published as a web page.
 *
 * @type {import('astro').AstroUserConfig}
 */
export default {
  ...site,
  outDir: '.cv-build',
  integrations: [
    {
      name: 'cv-documents',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          injectRoute({ pattern: '/cv/[version]/[lang]', entrypoint: './src/cv/document.astro' });
        },
      },
    },
  ],
};
