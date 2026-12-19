/**
 * Saves the exact banner text for the current banner hash to
 * docs/consent-banners/<hash>.json. Each consent record stores only the hash;
 * this archive turns it back into the words the visitor saw, which EDPB
 * Guidelines 05/2020 (paragraph 108) ask a controller to keep. Existing files
 * are never changed. Run after editing the banner: `npm run banner:archive`.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { bannerContent, bannerHash } from '../src/lib/banner-hash.ts';

const hash = bannerHash();
const file = new URL(`../docs/consent-banners/${hash}.json`, import.meta.url);

if (existsSync(file)) {
  console.log(`Banner ${hash} is already archived.`);
} else {
  const archived = { hash, archivedOn: new Date().toISOString().slice(0, 10), ...bannerContent() };
  writeFileSync(file, `${JSON.stringify(archived, null, 2)}\n`);
  console.log(`Archived banner ${hash}. Commit docs/consent-banners/${hash}.json with the change.`);
}
