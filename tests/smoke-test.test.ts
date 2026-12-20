import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checks, runChecks } from '../scripts/smoke-test.ts';

/**
 * The smoke test runs against the live site only after a deployment, so its
 * own logic is checked here against a fake site that answers like the real one.
 */

const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "object-src 'none'",
};

function healthySite(url: string, init?: RequestInit): Response {
  const { pathname } = new URL(url);
  const language = new Headers(init?.headers).get('Accept-Language') ?? '';
  if (pathname === '/') {
    return new Response(null, {
      status: 302,
      headers: {
        Location: language.startsWith('pl') ? 'https://site.test/pl/' : 'https://site.test/en/',
      },
    });
  }
  if (pathname.endsWith('.pdf')) {
    return new Response('%PDF', { headers: { 'Content-Type': 'application/pdf' } });
  }
  if (pathname === '/api/consent') return new Response(null, { status: 405 });
  if (pathname.startsWith('/pl/') || pathname.startsWith('/en/')) {
    const lang = pathname.slice(1, 3);
    return new Response(`<!doctype html><html lang="${lang}">`, { headers: securityHeaders });
  }
  return new Response('Not found', { status: 404 });
}

test('a healthy site passes every check', async () => {
  const failures = await runChecks('https://site.test', (url, init) =>
    Promise.resolve(healthySite(url, init)),
  );
  assert.deepEqual(failures, []);
});

test('a missing security header is reported', async () => {
  const failures = await runChecks('https://site.test', async (url, init) => {
    const response = healthySite(url, init);
    if (new URL(url).pathname !== '/en/lab/') return response;
    return new Response(await response.text(), {
      headers: { 'Strict-Transport-Security': 'max-age=1' },
    });
  });
  assert.deepEqual(failures, ['/en/lab/: no Content-Security-Policy header']);
});

test('a failed request is reported instead of stopping the run', async () => {
  const failures = await runChecks('https://site.test', () =>
    Promise.reject(new Error('connection refused')),
  );
  assert.equal(failures.length, checks.length);
  assert.match(failures[0] ?? '', /connection refused/);
});
