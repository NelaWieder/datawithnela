import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

/**
 * public/_headers is applied by Cloudflare, not by `astro preview`, so the
 * browser tests never see it. These checks keep the file parseable and stop
 * a protective header from disappearing in a later edit.
 */

type Rules = Map<string, Map<string, string>>;

function parseHeaders(source: string): Rules {
  const rules: Rules = new Map();
  let current: Map<string, string> | undefined;
  for (const line of source.split('\n')) {
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = new Map();
      rules.set(line.trim(), current);
      continue;
    }
    assert.ok(current, `Header before any path pattern: "${line.trim()}"`);
    const separator = line.indexOf(':');
    assert.ok(separator > 0, `Not a "Name: value" line: "${line.trim()}"`);
    current.set(line.slice(0, separator).trim().toLowerCase(), line.slice(separator + 1).trim());
  }
  return rules;
}

const rules = parseHeaders(readFileSync('public/_headers', 'utf8'));
const everyPage = rules.get('/*') ?? new Map<string, string>();

test('every response carries the baseline security headers', () => {
  assert.match(everyPage.get('strict-transport-security') ?? '', /max-age=31536000/);
  assert.equal(everyPage.get('x-content-type-options'), 'nosniff');
  assert.equal(everyPage.get('referrer-policy'), 'strict-origin-when-cross-origin');
});

test('GTM Preview can connect: nothing cuts the page off from the window that opened it', () => {
  // "same-origin" and "same-origin-allow-popups" both break Tag Assistant (docs/gtm-setup.md).
  assert.equal(everyPage.has('cross-origin-opener-policy'), false);
});

test('the content security policy blocks framing, plugins and base-tag hijacking', () => {
  const directives = new Map(
    (everyPage.get('content-security-policy') ?? '')
      .split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...values]) => [name, values.join(' ')]),
  );
  assert.equal(directives.get('frame-ancestors'), "'none'");
  assert.equal(directives.get('object-src'), "'none'");
  assert.equal(directives.get('base-uri'), "'self'");
  assert.equal(directives.get('form-action'), "'self'");
  // No embedded videos, maps or widgets (ADR-0017).
  assert.equal(directives.get('frame-src'), "'none'");
  assert.equal(directives.get('media-src'), "'self'");
});

test('the content security policy lets the inline theme and banner scripts run', () => {
  // Both run before the first paint (BaseLayout.astro, ConsentBanner.astro).
  // A future script-src or default-src has to allow them, by hash for example.
  const policy = everyPage.get('content-security-policy') ?? '';
  const scripts = /(?:script-src(?:-elem)?|default-src)\s[^;]*/.exec(policy)?.[0];
  if (scripts !== undefined) assert.match(scripts, /'(?:unsafe-inline|sha256-[^']+)'/);
});

test('browser features the site never uses are switched off', () => {
  const policy = everyPage.get('permissions-policy') ?? '';
  for (const feature of ['camera', 'geolocation', 'microphone', 'payment']) {
    assert.match(policy, new RegExp(`(^|, )${feature}=\\(\\)`), `${feature} is not disabled`);
  }
  // The e-mail copy button needs the Clipboard API, so it must stay allowed.
  assert.doesNotMatch(policy, /clipboard-write=\(\)/);
});

test('only content-hashed build output is cached as immutable', () => {
  for (const [pattern, headers] of rules) {
    if ((headers.get('cache-control') ?? '').includes('immutable')) {
      assert.equal(pattern, '/_astro/*');
    }
  }
});

test('the indexing switch covers the whole site and never relies on robots.txt', () => {
  // Present while the site is hidden from search results, absent once it is open.
  for (const [pattern, headers] of rules) {
    const value = headers.get('x-robots-tag');
    if (value === undefined) continue;
    assert.equal(pattern, '/*', 'X-Robots-Tag must apply to every file, PDFs included');
    assert.equal(value, 'noindex');
  }
  // A crawler blocked by robots.txt would never see the header (Google Search Central).
  assert.doesNotMatch(readFileSync('public/robots.txt', 'utf8'), /^Disallow:\s*\/\S*/im);
});
