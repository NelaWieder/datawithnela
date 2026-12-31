/**
 * A quick check of the live site right after `wrangler deploy`: do the pages,
 * the PDFs, the language redirect and the API answer as expected? It only
 * reads: no consent is given and nothing is written to D1 (a GET on
 * /api/consent is refused before the database is touched).
 *
 * A failure means the deployment is broken. docs/operations.md explains how
 * to roll it back.
 *
 * Run: `SITE_URL=https://datawithnela.com node scripts/smoke-test.ts`
 */

import { readFileSync } from 'node:fs';

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

interface Check {
  path: string;
  /** Requested over plain http:// instead of https://. */
  insecure?: boolean;
  headers?: Record<string, string>;
  expect: (response: Response, body: string) => string | undefined;
}

/** Whether public/_headers asks search engines to keep the site out of their results. */
export function asksForNoindex(headersFile: string): boolean {
  return /^\s+X-Robots-Tag:\s*noindex\s*$/im.test(headersFile);
}

/** The live site must match the repository: hidden while the header is there, open once it is gone. */
function indexingProblem(response: Response, noindex: boolean): string | undefined {
  const isHidden = /\bnoindex\b/i.test(response.headers.get('x-robots-tag') ?? '');
  if (noindex && !isHidden) return 'no X-Robots-Tag: noindex header, search engines may index it';
  if (!noindex && isHidden) return 'X-Robots-Tag: noindex is still sent, search engines skip it';
  return undefined;
}

/**
 * Cloudflare adds its scripts only to responses for real browsers, so pages are
 * requested the way Chrome does.
 */
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36',
  Accept: 'text/html',
};

/** The pages load only their own files; any other script was added on the way. */
function foreignScript(body: string): string | undefined {
  return /<script[^>]*\ssrc="((?:https?:)?\/\/[^"]+|\/cdn-cgi\/[^"]+)"/i.exec(body)?.[1];
}

function page(path: string, lang: 'pl' | 'en', noindex: boolean): Check {
  return {
    path,
    headers: BROWSER_HEADERS,
    expect: (response, body) => {
      if (response.status !== 200) return `status ${String(response.status)}, expected 200`;
      if (!body.includes(`<html lang="${lang}"`)) return `no <html lang="${lang}">`;
      // public/_headers is applied by Cloudflare only, so this is the first place it can be seen.
      if (!response.headers.get('strict-transport-security'))
        return 'no Strict-Transport-Security header';
      if (!response.headers.get('content-security-policy'))
        return 'no Content-Security-Policy header';
      const script = foreignScript(body);
      if (script) return `a script the site does not contain was added: ${script}`;
      return indexingProblem(response, noindex);
    },
  };
}

function pdf(path: string, noindex: boolean): Check {
  return {
    path,
    expect: (response) => {
      if (response.status !== 200) return `status ${String(response.status)}, expected 200`;
      if (!response.headers.get('content-type')?.startsWith('application/pdf')) {
        return `content type ${response.headers.get('content-type') ?? 'missing'}, expected application/pdf`;
      }
      return indexingProblem(response, noindex);
    },
  };
}

function redirect(language: string, target: string): Check {
  return {
    path: '/',
    headers: { 'Accept-Language': language },
    expect: (response) => {
      if (response.status !== 302) return `status ${String(response.status)}, expected 302`;
      const location = response.headers.get('location') ?? '';
      if (!location.endsWith(target)) return `redirects to "${location}", expected ${target}`;
      return undefined;
    },
  };
}

function status(path: string, expected: number): Check {
  return {
    path,
    expect: (response) =>
      response.status === expected
        ? undefined
        : `status ${String(response.status)}, expected ${String(expected)}`,
  };
}

/** Cloudflare's "Always Use HTTPS" setting: nobody reads the site unencrypted. */
function httpsRedirect(path: string): Check {
  return {
    path,
    insecure: true,
    expect: (response) => {
      const location = response.headers.get('location') ?? '';
      return [301, 308].includes(response.status) && location.startsWith('https://')
        ? undefined
        : `http:// answers ${String(response.status)}, expected a permanent redirect to https://`;
    },
  };
}

export function createChecks(noindex: boolean): readonly Check[] {
  return [
    redirect('pl-PL,pl;q=0.9', '/pl/'),
    redirect('en-GB,en;q=0.9', '/en/'),
    page('/pl/', 'pl', noindex),
    page('/en/', 'en', noindex),
    page('/pl/lab/', 'pl', noindex),
    page('/en/lab/', 'en', noindex),
    page('/pl/polityka-prywatnosci/', 'pl', noindex),
    page('/en/privacy-policy/', 'en', noindex),
    pdf('/cv/Nela_Wieder_CV_PL.pdf', noindex),
    pdf('/cv/Nela_Wieder_CV_EN.pdf', noindex),
    // The Worker answers /api/*: the consent endpoint accepts only POST.
    status('/api/consent', 405),
    httpsRedirect('/pl/'),
    status('/smoke-test-missing-page/', 404),
  ];
}

const REQUEST_TIMEOUT_MS = 10_000;

/** Runs every check once and returns one line per failure. */
export async function runChecks(
  baseUrl: string,
  checks: readonly Check[],
  fetchImpl: Fetch = fetch,
): Promise<string[]> {
  const failures: string[] = [];
  for (const check of checks) {
    const target = new URL(check.path, baseUrl);
    if (check.insecure) target.protocol = 'http:';
    const url = target.toString();
    try {
      const response = await fetchImpl(url, {
        redirect: 'manual',
        // A site that accepts the connection but never answers is down too.
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { 'User-Agent': 'datawithnela-smoke-test', ...check.headers },
      });
      const problem = check.expect(response, await response.text());
      if (problem) failures.push(`${check.path}: ${problem}`);
    } catch (error) {
      failures.push(`${check.path}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return failures;
}

if (import.meta.main) {
  const baseUrl = process.env.SITE_URL ?? 'https://datawithnela.com';
  const noindex = asksForNoindex(
    readFileSync(new URL('../public/_headers', import.meta.url), 'utf8'),
  );
  const checks = createChecks(noindex);
  console.log(`Search engines: ${noindex ? 'asked not to index the site' : 'welcome'}.`);
  // A new version reaches every Cloudflare location within seconds; a few
  // attempts keep a slow edge from failing a good deployment.
  const attempts = 5;
  const pauseMs = 10_000;

  let failures: string[] = [];
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    failures = await runChecks(baseUrl, checks);
    if (failures.length === 0) {
      console.log(`Smoke test passed: ${String(checks.length)} checks on ${baseUrl}.`);
      process.exit(0);
    }
    if (attempt < attempts) {
      console.log(
        `Attempt ${String(attempt)} of ${String(attempts)}: ${String(failures.length)} failed, retrying in 10 s.`,
      );
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }
  }
  console.error(`Smoke test failed on ${baseUrl}:\n- ${failures.join('\n- ')}`);
  console.error('See "Rolling back a release" in docs/operations.md.');
  process.exit(1);
}
