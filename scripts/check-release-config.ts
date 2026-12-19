/**
 * Stops a deployment while configuration that only exists in Nela's accounts
 * is still a placeholder in the repository. Runs in the deploy job before
 * `wrangler deploy`; pull requests can be merged before the accounts exist.
 * Run: `node scripts/check-release-config.ts`.
 */
import { readFileSync } from 'node:fs';
import { GTM_PLACEHOLDER, MOUSEFLOW_PLACEHOLDER, tags } from '../src/data/tags.ts';

const problems: string[] = [];

const wranglerConfig = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
const databaseId = /"database_id":\s*"([^"]+)"/.exec(wranglerConfig)?.[1];
if (!databaseId || /^0{8}-/.test(databaseId)) {
  problems.push(
    'wrangler.jsonc: set d1_databases[0].database_id to the ID printed by `wrangler d1 create datawithnela`.',
  );
}

if (tags.gtmContainerId === GTM_PLACEHOLDER || !/^GTM-[A-Z0-9]{6,9}$/.test(tags.gtmContainerId)) {
  problems.push('src/data/tags.ts: set gtmContainerId to the ID of the GTM web container.');
}

if (
  tags.mouseflowProjectId === MOUSEFLOW_PLACEHOLDER ||
  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(tags.mouseflowProjectId)
) {
  problems.push('src/data/tags.ts: set mouseflowProjectId to the ID of the Mouseflow website.');
}

if (problems.length > 0) {
  console.error(`Not ready to deploy:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('Release configuration is complete.');
