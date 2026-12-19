/**
 * POST /api/events: first-party statistics (ADR-0009). After consent to
 * Statistics the browser sends each page view and each event of the data
 * contract here as well as to GA4, so the two can be compared on /lab.
 *
 * Only daily counts are stored: no visitor identifier, no IP address, no user
 * agent, no referrer and no time finer than a day. Free-text parameters are
 * dropped and unknown pages are counted as '(other)', so the table cannot grow
 * beyond a few hundred rows a day, whatever a script sends.
 *
 * The endpoint writes at most DAILY_WRITE_CAP rows a day. D1's free plan
 * allows 100,000 writes a day for the whole database, and the consent records
 * must always have room (ADR-0003).
 */
import { z } from 'zod';
import { commonParameters, trackingPlan, type ParameterSpec } from '../src/data/tracking-plan.ts';
import { monthsAgo } from './consent.ts';
import type { D1Database } from './d1.ts';
import { readJsonPost, reply } from './http.ts';

/** Daily counts are kept as long as the AI agent log, then deleted by the cron job. */
export const SITE_EVENTS_RETENTION_MONTHS = 25;

/** A fifth of D1's free daily writes; the rest stays for consent records and the agent log. */
export const DAILY_WRITE_CAP = 20_000;

export const OTHER_PAGE = '(other)';

const MAX_BODY_BYTES = 512;

/** The site's pages (CLAUDE.md, section 4). */
const PAGES = new Set([
  '/pl/',
  '/en/',
  '/pl/lab/',
  '/en/lab/',
  '/pl/polityka-prywatnosci/',
  '/en/privacy-policy/',
]);

const eventNames = ['page_view', ...Object.keys(trackingPlan)] as [string, ...string[]];

export const siteEventSchema = z.strictObject({
  event: z.enum(eventNames),
  path: z.string().max(200),
  parameters: z.record(z.string().max(40), z.string().max(80)),
});

export type SiteEvent = z.infer<typeof siteEventSchema>;

export interface EventsEnv {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
}

/** A page of the site, or OTHER_PAGE. The query string never reaches this point. */
export function countedPage(path: string): string {
  return PAGES.has(path) ? path : OTHER_PAGE;
}

/**
 * The parameters worth counting: those with a fixed list of values in the
 * data contract, and only with one of those values. Everything else, free text
 * included, is dropped, so a value typed by a visitor can never be stored.
 */
export function countedDetail(event: string, parameters: Record<string, string>): string {
  const specs: Record<string, ParameterSpec> = {
    ...commonParameters,
    ...(event in trackingPlan ? trackingPlan[event as keyof typeof trackingPlan].parameters : {}),
  };
  return Object.keys(parameters)
    .filter((key) => {
      const value = parameters[key];
      return value !== undefined && specs[key]?.values?.includes(value) === true;
    })
    .sort()
    .map((key) => `${key}=${parameters[key] ?? ''}`)
    .join('&');
}

export async function handleEvents(
  request: Request,
  env: EventsEnv,
  now: Date = new Date(),
): Promise<Response> {
  const body = await readJsonPost(request, env.ALLOWED_ORIGINS, MAX_BODY_BYTES);
  if ('response' in body) return body.response;

  const parsed = siteEventSchema.safeParse(body.json);
  if (!parsed.success) return reply(400);
  const { event, path, parameters } = parsed.data;

  const day = now.toISOString().slice(0, 10);
  try {
    // One statement: the row is added or counted up only while the day's
    // total is under the cap. Reading today's rows is cheap, writing is not.
    await env.DB.prepare(
      `INSERT INTO site_events (day, event, path, detail, hits)
       SELECT ?, ?, ?, ?, 1
       WHERE (SELECT COALESCE(SUM(hits), 0) FROM site_events WHERE day = ?) < ?
       ON CONFLICT (day, event, path, detail) DO UPDATE SET hits = hits + 1`,
    )
      .bind(day, event, countedPage(path), countedDetail(event, parameters), day, DAILY_WRITE_CAP)
      .run();
  } catch {
    // D1 unavailable or out of writes. Statistics are never worth a retry or
    // an error in the visitor's console, so the event is dropped.
  }
  return reply(204);
}

/** Daily cron job: deletes counts older than the retention period. */
export async function deleteExpiredSiteEvents(
  db: D1Database,
  now: Date = new Date(),
): Promise<void> {
  const cutoff = monthsAgo(now, SITE_EVENTS_RETENTION_MONTHS).toISOString().slice(0, 10);
  await db.prepare('DELETE FROM site_events WHERE day < ?').bind(cutoff).run();
}
