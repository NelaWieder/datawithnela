/**
 * Measures how fast the live site loads for a visitor on a phone, with
 * Lighthouse in its default mobile profile. scripts/lighthouse.ts checks the
 * built files in CI; this one also covers what only production has: Cloudflare,
 * the Worker and anything added on the way.
 *
 * It scores only performance. The other categories do not change between
 * deployments, and SEO would fail while the site is hidden from search engines.
 *
 * It never gives consent, so GTM, GA4 and Mouseflow do not load, and every
 * request to /api/ is blocked, so nothing is written to D1.
 *
 * Run: `SITE_URL=https://datawithnela.com node scripts/live-speed.ts`
 * CHROMIUM_PATH can point to an existing Chromium instead of Playwright's own.
 */
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { chromium } from 'playwright';

export interface Measurement {
  /** Lighthouse performance score, from 0 to 100. */
  score: number;
  /** Largest Contentful Paint in milliseconds. */
  lcp: number;
}

/**
 * CI holds every release to a score of 95. The alarm is set lower, because the
 * network adds noise and an alarm should mean a clear slowdown.
 */
const MIN_SCORE = 90;

/** The "good" limit of Core Web Vitals. */
const LCP_LIMIT = 2500;

const MAX_RUNS = 3;

const PATHS = ['/pl/', '/en/', '/pl/lab/', '/en/lab/'];

/**
 * The best of the runs counts: a busy test machine or network can only make a
 * page look slower than it is, while a real slowdown shows in every run. For the
 * same reason a page is measured again only while it misses a limit.
 */
export function bestOf(runs: readonly Measurement[]): Measurement {
  return {
    score: Math.max(...runs.map((run) => run.score)),
    lcp: Math.min(...runs.map((run) => run.lcp)),
  };
}

/** One line per limit the page misses. */
export function slowdowns(path: string, { score, lcp }: Measurement): string[] {
  const problems: string[] = [];
  if (score < MIN_SCORE) {
    problems.push(`${path}: performance ${String(score)}, expected at least ${String(MIN_SCORE)}`);
  }
  if (lcp > LCP_LIMIT) {
    problems.push(`${path}: LCP ${lcp.toFixed(0)} ms, expected at most ${String(LCP_LIMIT)} ms`);
  }
  return problems;
}

async function measure(url: string, port: number): Promise<Measurement> {
  const result = await lighthouse(url, {
    port,
    logLevel: 'error',
    onlyCategories: ['performance'],
    blockedUrlPatterns: ['*/api/*'],
  });
  const score = result?.lhr.categories.performance?.score;
  const lcp = result?.lhr.audits['largest-contentful-paint']?.numericValue;
  // Lighthouse reports an unreachable page as an error inside the result.
  if (result?.lhr.runtimeError) throw new Error(`${url}: ${result.lhr.runtimeError.message}`);
  if (typeof score !== 'number' || lcp === undefined) throw new Error(`${url}: no measurement`);
  return { score: Math.round(score * 100), lcp };
}

if (import.meta.main) {
  const baseUrl = process.env.SITE_URL ?? 'https://datawithnela.com';
  const chrome = await chromeLauncher.launch({
    chromePath: process.env.CHROMIUM_PATH ?? chromium.executablePath(),
    chromeFlags: ['--headless=new', '--no-sandbox'],
  });
  const failures: string[] = [];
  try {
    for (const path of PATHS) {
      const runs: Measurement[] = [];
      let problems: string[];
      do {
        runs.push(await measure(new URL(path, baseUrl).toString(), chrome.port));
        problems = slowdowns(path, bestOf(runs));
      } while (problems.length > 0 && runs.length < MAX_RUNS);
      const all = runs.map(
        ({ score, lcp }) => `performance ${String(score)}, LCP ${lcp.toFixed(0)} ms`,
      );
      console.log(`${path}  ${all.join(' | ')}`);
      failures.push(...problems);
    }
  } finally {
    chrome.kill();
  }
  if (failures.length > 0) {
    console.error(`Slower than expected on ${baseUrl}:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
}
