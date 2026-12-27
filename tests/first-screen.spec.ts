import { expect, test } from '@playwright/test';

for (const path of ['/pl/', '/en/']) {
  test(`${path} shows the current role and two main buttons at every width`, async ({ page }) => {
    await page.goto(path);
    const hero = page.locator('main header').first();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(hero.locator('[data-hero-role]')).toBeVisible();
      await expect(hero.locator('[data-button]:visible')).toHaveCount(2);
      await expect(hero.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
      await expect(hero.getByRole('link', { name: 'Lab' })).toBeVisible();
    }
  });

  test(`${path} tells the role and the result on every closed project card`, async ({ page }) => {
    await page.goto(path);
    const cards = page.locator('#projects article');
    for (const card of await cards.all()) {
      const summary = card.locator('> dl');
      await expect(summary.locator('dd')).toHaveCount(2);
      await expect(summary).toBeVisible();
      // The open card tells the same in full, so the short version steps aside.
      await card.locator('summary').click();
      await expect(summary).toBeHidden();
    }
  });
}
