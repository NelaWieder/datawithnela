import { defineMiddleware } from 'astro:middleware';
import { correctPolishPage } from './lib/polish-typography';

/**
 * Runs while pages are generated (and in the dev server), never for a visitor:
 * the site is static (CLAUDE.md, section 3). The CV documents behind the PDFs
 * keep ordinary spaces, which every recruitment system can read (ADR-0015).
 */
export const onRequest = defineMiddleware(async ({ url }, next) => {
  const response = await next();
  if (url.pathname.startsWith('/cv/')) return response;
  if (!response.headers.get('content-type')?.includes('text/html')) return response;
  return new Response(correctPolishPage(await response.text()), response);
});
