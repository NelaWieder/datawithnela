import { expect, test, type Page } from '@playwright/test';

// SEO is a target requirement (CLAUDE.md, section 7a). These checks run on the
// built pages, so a missing tag or a broken structured-data graph fails CI.
const indexed = [
  '/pl/',
  '/en/',
  '/pl/lab/',
  '/en/lab/',
  '/pl/polityka-prywatnosci/',
  '/en/privacy-policy/',
];

const meta = (page: Page, selector: string) => page.locator(selector).getAttribute('content');

test('every indexed page has a unique title and description of a useful length', async ({
  page,
}) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of indexed) {
    await page.goto(path);
    const title = await page.title();
    const description = (await meta(page, 'meta[name="description"]')) ?? '';
    expect(title.length, `${path} title`).toBeGreaterThan(10);
    expect(title.length, `${path} title`).toBeLessThanOrEqual(70);
    expect(description.length, `${path} description`).toBeGreaterThanOrEqual(70);
    expect(description.length, `${path} description`).toBeLessThanOrEqual(160);
    titles.add(title);
    descriptions.add(description);
  }
  expect(titles.size).toBe(indexed.length);
  expect(descriptions.size).toBe(indexed.length);
});

for (const path of indexed) {
  test(`${path} has canonical, hreflang, link preview and structured data`, async ({ page }) => {
    await page.goto(path);

    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe(new URL(path, 'https://datawithnela.com').href);
    for (const hreflang of ['pl', 'en', 'x-default']) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`)).toHaveCount(1);
    }

    // The preview image exists and has the size the tags promise.
    const image = await meta(page, 'meta[property="og:image"]');
    expect(image).toMatch(/^https:\/\/datawithnela\.com\/og\/datawithnela-(pl|en)\.png$/);
    const response = await page.request.get(new URL(image ?? '').pathname);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
    expect(await meta(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');

    expect(await meta(page, 'meta[property="og:type"]')).toBe(
      path === '/pl/' || path === '/en/' ? 'profile' : 'website',
    );

    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(scripts).toHaveLength(1);
    const data = JSON.parse(scripts[0] ?? '') as { '@graph': Record<string, unknown>[] };
    const types = data['@graph'].map((node) => node['@type']);
    expect(types).toEqual([
      'WebSite',
      'Person',
      path === '/pl/' || path === '/en/' ? 'ProfilePage' : 'WebPage',
    ]);
    // The facts an AI answer or knowledge panel needs about the person.
    const person = data['@graph'][1];
    expect(person?.description).toEqual(expect.any(String));
    expect(person?.knowsAbout).toEqual(expect.arrayContaining([expect.any(String)]));
    expect(JSON.stringify(person?.knowsAbout)).not.toMatch(/rozwijam|learning/);
    expect(person?.sameAs).toContain('https://github.com/NelaWieder');
    const pageNode = data['@graph'][2];
    expect(pageNode?.url).toBe(canonical);
    // Every reference points to a node defined in the same graph.
    const ids = new Set(data['@graph'].map((node) => node['@id']));
    const references = JSON.stringify(data).match(/"@id":"[^"]+"/g) ?? [];
    for (const reference of references) {
      expect(ids.has(reference.slice(7, -1)), reference).toBe(true);
    }
  });
}

test('the icon is published in a format Google Search can show', async ({ page }) => {
  await page.goto('/pl/');
  for (const [selector, type] of [
    ['link[rel="icon"][href$=".ico"]', /icon/],
    ['link[rel="apple-touch-icon"]', /png/],
  ] as const) {
    const href = await page.locator(selector).getAttribute('href');
    const response = await page.request.get(href ?? '');
    expect(response.status(), selector).toBe(200);
    expect(response.headers()['content-type'], selector).toMatch(type);
  }
});

test('the sitemap links the two languages of every page', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  const entries = sitemap.match(/<url>.*?<\/url>/gs) ?? [];
  expect(entries).toHaveLength(indexed.length);
  for (const entry of entries) {
    expect(entry.match(/hreflang="(pl|en)"/g), entry).toHaveLength(2);
  }
});

test('the 404 page is not indexed and has no structured data', async ({ page }) => {
  await page.goto('/404.html');
  expect(await meta(page, 'meta[name="robots"]')).toBe('noindex');
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});
