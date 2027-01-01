import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pagePaths } from '../src/i18n/ui.ts';
import { asksForNoindex, createChecks, runChecks } from '../scripts/smoke-test.ts';

/**
 * The smoke test runs against the live site only after a deployment, so its
 * own logic is checked here against a fake site that answers like the real one.
 */

const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "object-src 'none'",
};

function healthySite(url: string, init?: RequestInit): Response {
  const { pathname, protocol } = new URL(url);
  if (protocol === 'http:') {
    return new Response(null, {
      status: 301,
      headers: { Location: `https://site.test${pathname}` },
    });
  }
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

/** The same site while public/_headers keeps it out of search results. */
function hiddenSite(url: string, init?: RequestInit): Response {
  const response = healthySite(url, init);
  if (response.status === 200) response.headers.set('X-Robots-Tag', 'noindex');
  return response;
}

const openChecks = createChecks(false);
const hiddenChecks = createChecks(true);

test('a healthy site passes every check', async () => {
  const failures = await runChecks('https://site.test', openChecks, (url, init) =>
    Promise.resolve(healthySite(url, init)),
  );
  assert.deepEqual(failures, []);
});

test('a missing security header is reported', async () => {
  const failures = await runChecks('https://site.test', openChecks, async (url, init) => {
    const response = healthySite(url, init);
    if (new URL(url).pathname !== '/en/lab/') return response;
    return new Response(await response.text(), {
      headers: { 'Strict-Transport-Security': 'max-age=1' },
    });
  });
  assert.deepEqual(failures, ['/en/lab/: no Content-Security-Policy header']);
});

test('a failed request is reported instead of stopping the run', async () => {
  const failures = await runChecks('https://site.test', openChecks, () =>
    Promise.reject(new Error('connection refused')),
  );
  assert.equal(failures.length, openChecks.length);
  assert.match(failures[0] ?? '', /connection refused/);
});

test('while indexing is off, every page and PDF must say noindex', async () => {
  const hidden = await runChecks('https://site.test', hiddenChecks, (url, init) =>
    Promise.resolve(hiddenSite(url, init)),
  );
  assert.deepEqual(hidden, []);

  const exposed = await runChecks('https://site.test', hiddenChecks, (url, init) =>
    Promise.resolve(healthySite(url, init)),
  );
  // Every page and two PDFs.
  assert.equal(exposed.length, pagePaths.length + 2);
  assert.match(exposed.join('\n'), /Nela_Wieder_CV_PL\.pdf: no X-Robots-Tag: noindex/);
});

test('once indexing is on, a leftover noindex is reported', async () => {
  const failures = await runChecks('https://site.test', openChecks, (url, init) =>
    Promise.resolve(hiddenSite(url, init)),
  );
  assert.equal(failures.length, pagePaths.length + 2);
});

test('the noindex switch is read from the headers file, not from its comments', () => {
  assert.equal(asksForNoindex('/*\n  X-Robots-Tag: noindex\n'), true);
  assert.equal(asksForNoindex('/*\n  # X-Robots-Tag: noindex\n'), false);
  assert.equal(asksForNoindex('/*\n  X-Content-Type-Options: nosniff\n'), false);
});

test('a page readable without encryption is reported', async () => {
  const failures = await runChecks('https://site.test', openChecks, (url, init) =>
    Promise.resolve(healthySite(url.replace('http:', 'https:'), init)),
  );
  assert.deepEqual(failures, [
    '/pl/: http:// answers 200, expected a permanent redirect to https://',
  ]);
});

test('a script added by Cloudflare is reported', async () => {
  const failures = await runChecks('https://site.test', openChecks, async (url, init) => {
    const response = healthySite(url, init);
    if (url !== 'https://site.test/pl/') return response;
    const beacon =
      '<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js"></script>';
    return new Response((await response.text()) + beacon, { headers: securityHeaders });
  });
  assert.deepEqual(failures, [
    '/pl/: a script the site does not contain was added: https://static.cloudflareinsights.com/beacon.min.js',
  ]);
});
