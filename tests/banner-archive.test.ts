import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bannerContent, bannerHash } from '../src/lib/banner-hash.ts';

/**
 * A consent record stores only a hash of the banner. The proof is complete only
 * if the exact text behind every hash stays available, so a banner change
 * cannot be merged without its archived copy.
 */
test('the current banner text is archived under its hash', () => {
  const hash = bannerHash();
  const file = new URL(`../docs/consent-banners/${hash}.json`, import.meta.url);
  assert.ok(
    existsSync(file),
    `The banner changed (hash ${hash}). Run \`npm run banner:archive\` and commit the new file.`,
  );
  const archived = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  assert.equal(archived.hash, hash);
  assert.match(String(archived.archivedOn), /^\d{4}-\d{2}-\d{2}$/);
  const expected = JSON.parse(JSON.stringify(bannerContent())) as Record<string, unknown>;
  for (const [key, value] of Object.entries(expected)) assert.deepEqual(archived[key], value);
});
