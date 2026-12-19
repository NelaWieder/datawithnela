import { expect, test } from '@playwright/test';

/**
 * ADR-0010: the site is open to search engines and every AI crawler, and
 * offers AI agents a plain-text summary at /llms.txt.
 */
const aiCrawlers = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'Claude-SearchBot',
  'Claude-User',
  'ClaudeBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
];

test('robots.txt welcomes every named AI crawler and points to the sitemap', async ({
  request,
}) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200);
  const robots = await response.text();
  expect(robots).not.toMatch(/^Disallow:\s*\/\S*/m);
  for (const crawler of aiCrawlers) {
    expect(robots, crawler).toContain(`User-agent: ${crawler}`);
  }
  expect(robots).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes');
  const sitemap = /^Sitemap: (\S+)$/m.exec(robots)?.[1] ?? '';
  const sitemapResponse = await request.get(new URL(sitemap).pathname);
  expect(sitemapResponse.status()).toBe(200);
});

test('llms.txt is plain Markdown that links only to pages that exist', async ({ request }) => {
  const response = await request.get('/llms.txt');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  const text = await response.text();
  expect(text.startsWith('# Nela Wieder\n\n> ')).toBe(true);

  const links = [...text.matchAll(/\]\((https:\/\/datawithnela\.com[^)#]*)/g)].map(
    (match) => match[1] ?? '',
  );
  expect(links.length).toBeGreaterThan(5);
  // The PDFs are generated after the end-to-end tests (`npm run pdf`), which
  // checks them on its own.
  for (const link of new Set(links.filter((url) => !url.endsWith('.pdf')))) {
    const page = await request.get(new URL(link).pathname);
    expect(page.status(), link).toBe(200);
  }
});
