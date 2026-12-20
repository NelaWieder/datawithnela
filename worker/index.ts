/**
 * The only server code of the site (CLAUDE.md, section 3). Every page is a
 * static file. The Worker redirects the root URL to /pl/ or /en/, answers
 * /api/*, and passes every other page through from static assets, counting
 * requests from known AI agents on the way (ADR-0007). Content-hashed build
 * files under /_astro/ never reach it. A daily cron job applies the retention
 * periods of the D1 tables.
 */
import {
  classifyUserAgent,
  deleteExpiredAgentVisits,
  loggedPath,
  recordAgentVisit,
} from './agents.ts';
import { deleteOldBudgets } from './budget.ts';
import { deleteExpiredConsents, handleConsent, type ConsentEnv } from './consent.ts';
import { deleteExpiredSiteEvents, handleEvents } from './events.ts';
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

function route(request: Request, env: Env, url: URL): Promise<Response> | Response {
  if (url.pathname === '/') return redirectByLanguage(request, url);
  if (url.pathname === '/api/consent') return handleConsent(request, env);
  if (url.pathname === '/api/events') return handleEvents(request, env);
  if (url.pathname.startsWith('/api/')) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request: Request, env: Env, context: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const response = await route(request, env, url);

    // The user agent is classified in memory. A person's request ends here
    // with nothing written; a known bot's request adds one to a daily counter.
    const agent = classifyUserAgent(request.headers.get('User-Agent'));
    if (agent && !url.pathname.startsWith('/api/')) {
      const path = loggedPath(url, response.status);
      // After the response, and never at its expense: a failed write is dropped.
      context.waitUntil(recordAgentVisit(env.DB, agent, path).catch(() => undefined));
    }
    return response;
  },

  scheduled(_controller: unknown, env: Env, context: ExecutionContext): void {
    context.waitUntil(
      Promise.all([
        deleteExpiredConsents(env.DB),
        deleteExpiredAgentVisits(env.DB),
        deleteExpiredSiteEvents(env.DB),
        deleteOldBudgets(env.DB),
      ]),
    );
  },
};
