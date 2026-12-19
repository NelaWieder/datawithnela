import { execSync } from 'node:child_process';

/**
 * The Git commit the site is built from. Each consent record carries it, so a
 * record points to the exact, publicly timestamped code of the banner that
 * collected it (CNIL recommendation on proof of consent). Build time only.
 */
export function siteVersion(): string {
  const fromCi = process.env.GITHUB_SHA;
  if (fromCi && /^[0-9a-f]{40}$/.test(fromCi)) return fromCi;
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    // Outside a Git checkout (e.g. a source archive): a recognisable placeholder.
    return '0000000';
  }
}
