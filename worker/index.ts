/**
 * The only server code of the site (CLAUDE.md, section 3). Every page is a
 * static file. This Worker runs first for the root URL, which it redirects to
 * /pl/ or /en/, and for /api/*. A daily cron job applies the retention period
 * of the consent log. All other requests are served straight from static assets.
 */
import { deleteExpiredConsents, handleConsent, type ConsentEnv } from './consent.ts';
import { negotiateLanguage } from './negotiate-language.ts';

interface Env extends ConsentEnv {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

function redirectByLanguage(request: Request, url: URL): Response {
  const lang = negotiateLanguage(request.headers.get('Accept-Language'));
  return new Response(null, {
    // 302, not 301: the target depends on the visitor, so browsers must not cache it.
    status: 302,
    headers: {
      Location: new URL(`/${lang}/`, url).toString(),
      Vary: 'Accept-Language',
      'Cache-Control': 'private, no-cache',
    },
  });
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const url = new URL(request.url);
    if (url.pathname === '/') return redirectByLanguage(request, url);
    if (url.pathname === '/api/consent') return handleConsent(request, env);
    if (url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }
    return env.ASSETS.fetch(request);
  },

  scheduled(_controller: unknown, env: Env, context: ExecutionContext): void {
    context.waitUntil(deleteExpiredConsents(env.DB));
  },
};
