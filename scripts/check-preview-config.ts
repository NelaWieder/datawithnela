/**
 * Stops a pull request preview (ADR-0011) until its test database exists, and
 * makes sure both config files point at the same one, so migrations never run
 * against a database the preview does not use.
 * Run: `node scripts/check-preview-config.ts`.
 */
import { readFileSync } from 'node:fs';

const read = (file: string): string => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

const idAfter = (text: string, marker: string): string | undefined =>
  /"database_id":\s*"([^"]+)"/.exec(text.slice(text.indexOf(marker)))?.[1];

const workerId = idAfter(read('wrangler.jsonc'), '"previews"');
const migrationsId = idAfter(read('wrangler.preview-db.jsonc'), '"d1_databases"');

const problems: string[] = [];
if (!workerId || /^0{8}-/.test(workerId)) {
  problems.push(
    'wrangler.jsonc: set previews.d1_databases[0].database_id to the ID printed by `wrangler d1 create datawithnela-preview --jurisdiction eu`.',
  );
}
if (workerId !== migrationsId) {
  problems.push(
    'wrangler.preview-db.jsonc: database_id must match the "previews" block of wrangler.jsonc.',
  );
}

if (problems.length > 0) {
  console.error(`Not ready for previews:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('Preview configuration is complete.');
