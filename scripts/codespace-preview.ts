/**
 * Serves the built site with the Worker and a local D1 database inside a GitHub
 * Codespace, so the site can be tested before release without a terminal or a
 * Cloudflare account. Started automatically by .devcontainer/devcontainer.json.
 * Nothing leaves the Codespace: consent records stay in .wrangler/state/.
 * Run: `npm run preview:codespace`.
 */
import { execFileSync, spawn } from 'node:child_process';

const PORT = '8787';
const { CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN } = process.env;

if (!CODESPACE_NAME || !GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN) {
  console.error('This script runs inside a GitHub Codespace. Locally, see docs/operations.md.');
  process.exit(1);
}

// The browser posts consent from the forwarded address, so the Worker must accept
// that Origin. --local-upstream stops wrangler from rewriting it to the
// production host from wrangler.jsonc.
const host = `${CODESPACE_NAME}-${PORT}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`;

const run = (args: string[]): void => {
  execFileSync('npx', args, { stdio: 'inherit' });
};

run(['astro', 'build']);
run(['wrangler', 'd1', 'migrations', 'apply', 'datawithnela', '--local']);

spawn(
  'npx',
  [
    'wrangler',
    'dev',
    '--local',
    '--ip',
    '0.0.0.0',
    '--port',
    PORT,
    '--local-upstream',
    host,
    '--upstream-protocol',
    'https',
    '--var',
    `ALLOWED_ORIGINS:https://${host}`,
  ],
  { stdio: 'inherit' },
).on('exit', (code) => process.exit(code ?? 0));
