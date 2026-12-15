import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { deviceStorage } from '../src/data/vendors';

/**
 * R1 promise (CLAUDE.md, section 12): the site writes nothing to the visitor's
 * device except the theme they choose, and talks to no other domain.
 */

async function storageKeys(page: Page) {
  return page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
  }));
}

const pages = [
  '/pl/',
  '/en/',
  '/pl/lab/',
  '/en/lab/',
  '/pl/polityka-prywatnosci/',
  '/en/privacy-policy/',
];

for (const path of pages) {
  test(`${path} stores nothing and calls no other domain before any interaction`, async ({
    page,
    context,
    baseURL,
  }) => {
    const foreignRequests: string[] = [];
    const ownOrigin = new URL(baseURL ?? '').origin;
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol !== 'data:' && url.origin !== ownOrigin) foreignRequests.push(url.href);
    });

    await page.goto(path, { waitUntil: 'networkidle' });

    expect(foreignRequests).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await storageKeys(page)).toEqual({ local: [], session: [] });
  });
}

test('the theme switch stores only the chosen theme', async ({ page, context }) => {
  await page.goto('/en/');
  await page.locator('[data-theme-toggle]').click();

  expect(await storageKeys(page)).toEqual({ local: ['theme'], session: [] });
  expect(await context.cookies()).toEqual([]);
});

/** Everything the browser holds for the site, as "type:key" pairs. */
async function storedItems(page: Page, context: BrowserContext): Promise<string[]> {
  const { local, session } = await storageKeys(page);
  const cookies = (await context.cookies()).map((cookie) => `cookie:${cookie.name}`);
  return [
    ...cookies,
    ...local.map((key) => `localStorage:${key}`),
    ...session.map((key) => `sessionStorage:${key}`),
  ];
}

test('everything stored on the device is documented in the privacy policy', async ({
  page,
  context,
}) => {
  const documented = deviceStorage.map((item) => `${item.type}:${item.key}`);

  for (const path of pages) {
    await page.goto(path);
    await page.locator('[data-theme-toggle]').click();
    for (const item of await storedItems(page, context)) {
      expect(documented, `${item} on ${path} is missing from src/data/vendors.ts`).toContain(item);
    }
  }
});
