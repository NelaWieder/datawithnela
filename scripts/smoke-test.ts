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

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

interface Check {
  path: string;
  headers?: Record<string, string>;
  expect: (response: Response, body: string) => string | undefined;
}

function page(path: string, lang: 'pl' | 'en'): Check {
  return {
    path,
    expect: (response, body) => {
      if (response.status !== 200) return `status ${String(response.status)}, expected 200`;
      if (!body.includes(`<html lang="${lang}"`)) return `no <html lang="${lang}">`;
      // public/_headers is applied by Cloudflare only, so this is the first place it can be seen.
      if (!response.headers.get('strict-transport-security'))
        return 'no Strict-Transport-Security header';
      if (!response.headers.get('content-security-policy'))
        return 'no Content-Security-Policy header';
      return undefined;
    },
  };
}

function pdf(path: string): Check {
  return {
    path,
    expect: (response) => {
      if (response.status !== 200) return `status ${String(response.status)}, expected 200`;
      if (!response.headers.get('content-type')?.startsWith('application/pdf')) {
        return `content type ${response.headers.get('content-type') ?? 'missing'}, expected application/pdf`;
      }
      return undefined;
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

export const checks: readonly Check[] = [
  redirect('pl-PL,pl;q=0.9', '/pl/'),
  redirect('en-GB,en;q=0.9', '/en/'),
  page('/pl/', 'pl'),
  page('/en/', 'en'),
  page('/pl/lab/', 'pl'),
  page('/en/lab/', 'en'),
  page('/pl/polityka-prywatnosci/', 'pl'),
  page('/en/privacy-policy/', 'en'),
  pdf('/cv/Nela_Wieder_CV_PL.pdf'),
  pdf('/cv/Nela_Wieder_CV_EN.pdf'),
  // The Worker answers /api/*: the consent endpoint accepts only POST.
  status('/api/consent', 405),
  status('/smoke-test-missing-page/', 404),
];

/** Runs every check once and returns one line per failure. */
export async function runChecks(baseUrl: string, fetchImpl: Fetch = fetch): Promise<string[]> {
  const failures: string[] = [];
  for (const check of checks) {
    const url = new URL(check.path, baseUrl).toString();
    try {
      const response = await fetchImpl(url, {
        redirect: 'manual',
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
  // A new version reaches every Cloudflare location within seconds; a few
  // attempts keep a slow edge from failing a good deployment.
  const attempts = 5;
  const pauseMs = 10_000;

  let failures: string[] = [];
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    failures = await runChecks(baseUrl);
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
