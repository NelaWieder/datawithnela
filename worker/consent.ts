/**
 * POST /api/consent: stores one proof-of-consent record in D1 (ADR-0003).
 *
 * The browser sends the visitor's decision after the banner has already
 * applied it, so this endpoint never decides what the page may load. If it
 * fails, the visitor's choice still works (fail-open for the visitor) and the
 * browser retries once on the next page view.
 *
 * Defences, from cheapest to most specific: method and size limits, an Origin
 * check, strict schema validation, and idempotency on consent_id + decided_at.
 * Rate limiting is a Cloudflare WAF rule in front of the Worker (docs/operations.md).
 * The request's IP address and user agent are never read here.
 */
import { z } from 'zod';
import type { D1Database } from './d1.ts';

/**
 * Rows older than this are deleted by the daily cron job (CLAUDE.md, section 6).
 * Three years covers the limitation period for damages claims and the time in
 * which a complaint about a visit can realistically arise; German supervisory
 * authorities recommend keeping proof for the limitation periods (DSK,
 * Orientierungshilfe Werbung, 3.7). A record is pseudonymous and tiny.
 */
export const RETENTION_MONTHS = 36;

/** Consent records are a few hundred bytes; anything larger is not ours. */
const MAX_BODY_BYTES = 1024;

/** A decision may be retried later, but never sent from the future. */
const CLOCK_SKEW_MS = 5 * 60 * 1000;

const consentState = z.enum(['granted', 'denied']);

/**
 * The only fields a record may contain. The object is strict: an unknown
 * field, for example a user agent added by mistake, rejects the request.
 */
export const consentRecordSchema = z.strictObject({
  consent_id: z.uuid({ version: 'v4' }),
  decided_at: z.iso.datetime({ offset: false, precision: 3 }),
  policy_version: z.string().regex(/^\d{1,3}\.\d{1,3}$/),
  banner_hash: z.string().regex(/^[0-9a-f]{16}$/),
  site_version: z.string().regex(/^[0-9a-f]{7,40}$/),
  method: z.enum(['accept_all', 'reject_all', 'save_settings']),
  preferences: consentState,
  statistics: consentState,
  recordings: consentState,
  lang: z.enum(['pl', 'en']),
  action: z.enum(['first_choice', 'update', 'withdraw']),
});

export type ConsentRecord = z.infer<typeof consentRecordSchema>;

/** Fields the browser sends, in a fixed order. */
export const recordFields = Object.keys(consentRecordSchema.shape) as (keyof ConsentRecord)[];

/** Every column of consent_log: the browser's fields plus the server's receipt time. */
export const consentColumns = [...recordFields, 'received_at'] as const;

export interface ConsentEnv {
  DB: D1Database;
  /** Comma-separated origins allowed to post, e.g. "https://datawithnela.com". */
  ALLOWED_ORIGINS: string;
}

function reply(status: number, headers: Record<string, string> = {}): Response {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

/** The date `months` calendar months before `now`, in UTC. */
export function monthsAgo(now: Date, months: number): Date {
  const date = new Date(now);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
}

function isAllowedOrigin(origin: string | null, allowed: string): boolean {
  if (!origin) return false;
  return allowed
    .split(',')
    .map((value) => value.trim())
    .includes(origin);
}

export async function handleConsent(
  request: Request,
  env: ConsentEnv,
  now: Date = new Date(),
): Promise<Response> {
  if (request.method !== 'POST') return reply(405, { Allow: 'POST' });

  // Browsers always send Origin on a cross-site or same-site POST from a script.
  // This stops other websites from writing records through a visitor's browser;
  // scripts outside a browser are limited by the WAF rule instead.
  if (!isAllowedOrigin(request.headers.get('Origin'), env.ALLOWED_ORIGINS)) return reply(403);

  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply(415);

  const declaredLength = Number(request.headers.get('Content-Length') ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return reply(413);
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) return reply(413);

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return reply(400);
  }

  const parsed = consentRecordSchema.safeParse(json);
  if (!parsed.success) return reply(400);
  const record = parsed.data;

  const decidedAt = new Date(record.decided_at).getTime();
  const oldest = monthsAgo(now, RETENTION_MONTHS).getTime();
  if (decidedAt > now.getTime() + CLOCK_SKEW_MS || decidedAt < oldest) return reply(400);

  try {
    // INSERT OR IGNORE: a retry of a record that already reached D1 is a no-op.
    await env.DB.prepare(
      `INSERT OR IGNORE INTO consent_log (${consentColumns.join(', ')})
       VALUES (${consentColumns.map(() => '?').join(', ')})`,
    )
      .bind(...recordFields.map((field) => record[field]), now.toISOString())
      .run();
  } catch {
    // D1 unavailable or its daily write limit reached. 503 tells the browser to
    // keep the record as pending and retry later; the visitor sees nothing.
    return reply(503, { 'Retry-After': '3600' });
  }

  return reply(204);
}

/** Daily cron job: deletes consent records older than the retention period. */
export async function deleteExpiredConsents(db: D1Database, now: Date = new Date()): Promise<void> {
  const cutoff = monthsAgo(now, RETENTION_MONTHS).toISOString();
  await db.prepare('DELETE FROM consent_log WHERE decided_at < ?').bind(cutoff).run();
}
