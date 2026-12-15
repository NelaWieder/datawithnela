/**
 * The only server code of the site (CLAUDE.md, section 3). Every page is a
 * static file; this Worker runs first for the root URL alone and redirects it
 * to /pl/ or /en/. All other requests are served straight from static assets.
 */
import { negotiateLanguage } from './negotiate-language.ts';

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const url = new URL(request.url);
    if (url.pathname !== '/') return env.ASSETS.fetch(request);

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
  },
};
