import { expect, test, type Page } from '@playwright/test';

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

for (const path of ['/pl/', '/en/', '/pl/lab/', '/en/lab/']) {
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
