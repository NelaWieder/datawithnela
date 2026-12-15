import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// WCAG 2.2 level AA, the target in CLAUDE.md, section 10.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const path of ['/pl/', '/en/', '/404.html']) {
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
