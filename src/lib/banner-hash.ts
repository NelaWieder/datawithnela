import { createHash } from 'node:crypto';
import { bannerTexts, consentCategories } from '../data/consent-config.ts';

/**
 * Fingerprint of every word the banner shows, in both languages. It runs at
 * build time only and goes into each consent record, so a record proves which
 * text the visitor saw. Any wording change gives a new hash.
 */
export function bannerHash(): string {
  return createHash('sha256').update(JSON.stringify(bannerContent())).digest('hex').slice(0, 16);
}

/** What the hash covers; docs/consent-banners/<hash>.json keeps a copy of it. */
export function bannerContent() {
  return { bannerTexts, consentCategories };
}
