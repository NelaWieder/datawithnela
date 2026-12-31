import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { deviceStorage, matchesStorageKey, vendors } from '../src/data/vendors';
import { pagePaths } from '../src/i18n/ui';
import { findEmbeds, revealEverything } from './embeds';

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

for (const path of [...pagePaths, '/404.html']) {
  test(`${path} stores nothing, embeds nothing and calls no other domain before consent`, async ({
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
    await revealEverything(page);

    expect(foreignRequests).toEqual([]);
    // Also what has not loaded yet, such as a lazy video (ADR-0017).
    expect(await findEmbeds(page)).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await storageKeys(page)).toEqual({ local: [], session: [] });
  });
}

test('without consent the theme switch stores the theme only for the visit', async ({
  page,
  context,
}) => {
  await page.goto('/en/');
  await page.locator('[data-theme-toggle]').click();

  expect(await storageKeys(page)).toEqual({ local: [], session: ['theme'] });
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
  for (const path of pagePaths) {
    await page.goto(path);
    await page.locator('[data-theme-toggle]').click();
    for (const item of await storedItems(page, context)) {
      const [type, ...rest] = item.split(':');
      const key = rest.join(':');
      const documented = deviceStorage.some(
        (entry) => entry.type === type && matchesStorageKey(entry, key),
      );
      expect(documented, `${item} on ${path} is missing from src/data/vendors.ts`).toBe(true);
    }
  }
});

test('every domain the browser contacts is documented in the privacy policy', async ({
  page,
  baseURL,
}) => {
  const ownHost = new URL(baseURL ?? '').host;
  const documented = new Set<string>(vendors.flatMap((vendor) => vendor.domains));
  const contacted = new Map<string, string>();
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol !== 'data:' && url.host !== ownHost) contacted.set(url.host, page.url());
  });

  for (const path of pagePaths) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.locator('[data-theme-toggle]').click();
  }

  for (const [host, from] of contacted) {
    expect(documented.has(host), `${host} (from ${from}) is missing from vendors[].domains`).toBe(
      true,
    );
  }
});
