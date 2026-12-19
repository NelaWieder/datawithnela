import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// WCAG 2.2 level AA, the target in CLAUDE.md, section 10.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const pages = [
  '/pl/',
  '/en/',
  '/pl/lab/',
  '/en/lab/',
  '/pl/polityka-prywatnosci/',
  '/en/privacy-policy/',
  '/404.html',
];

for (const path of pages) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${path} has no WCAG 2.2 AA violations in the ${colorScheme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);

      const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();

      expect(violations).toEqual([]);
    });
  }
}

test('the gallery preview is accessible when open', async ({ page }) => {
  await page.goto('/en/');
  await page.locator('[data-gallery-item]').first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();

  const { violations } = await new AxeBuilder({ page })
    .include('dialog[open]')
    .withTags(tags)
    .analyze();

  expect(violations).toEqual([]);
});

test('an expanded architecture decision is accessible', async ({ page }) => {
  await page.goto('/en/lab/');
  const record = page.locator('article[id^="adr-"] details').first();
  await record.locator('summary').click();
  await expect(record).toHaveAttribute('open');

  const { violations } = await new AxeBuilder({ page }).include('main').withTags(tags).analyze();

  expect(violations).toEqual([]);
});

test('the consent settings are accessible when open', async ({ page }) => {
  await page.goto('/pl/');
  await page.locator('[data-consent-choice="settings"]').click();
  await expect(page.locator('[data-consent-layer="settings"]')).toBeVisible();
  await expect(page.locator('#consent-title')).toBeFocused();

  const { violations } = await new AxeBuilder({ page })
    .include('[data-consent-banner]')
    .withTags(tags)
    .analyze();

  expect(violations).toEqual([]);
});

test('header and footer controls have a 44 px touch area on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/pl/');
  const controls = page.locator('header nav a, header nav button, footer a, footer button');
  await expect(controls).not.toHaveCount(0);

  const touchHeights = await controls.evaluateAll((elements) =>
    elements
      .filter((element) => !(element as HTMLElement).hidden)
      .map((element) => {
        const area = getComputedStyle(element, '::after');
        const height = area.position === 'absolute' ? parseFloat(area.height) : 0;
        return { text: element.textContent.trim(), height: Math.max(height, element.clientHeight) };
      }),
  );
  for (const { text, height } of touchHeights) {
    expect(height, `"${text}" is too small to tap`).toBeGreaterThanOrEqual(44);
  }
});
