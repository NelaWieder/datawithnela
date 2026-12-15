export type SiteLanguage = 'pl' | 'en';

/**
 * Picks the site language from an Accept-Language header (RFC 9110, section 12.5.4).
 *
 * Polish wins only when the visitor ranks it above English; every other case,
 * including a missing or malformed header, falls back to English. Location is
 * never used: a Polish speaker abroad still gets Polish.
 */
export function negotiateLanguage(header: string | null): SiteLanguage {
  if (!header) return 'en';

  let best: { lang: SiteLanguage; q: number } | undefined;

  for (const part of header.split(',')) {
    const [rawTag = '', ...params] = part.trim().split(';');
    const tag = rawTag.trim().toLowerCase();
    const primary = tag.split('-')[0];
    if (primary !== 'pl' && primary !== 'en') continue;

    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qParam === undefined ? 1 : Number(qParam.slice(2));
    if (!Number.isFinite(q) || q <= 0 || q > 1) continue;

    // Ties keep the first listed language, which is the visitor's stated order.
    if (best === undefined || q > best.q) best = { lang: primary, q };
  }

  return best?.lang ?? 'en';
}
