import { expect, test, type Locator, type Page } from '@playwright/test';

/** What the page answers when a visitor points, presses, copies or gets lost. */

async function open(page: Page, path: string): Promise<void> {
  await page.route('**/api/**', (route) => route.fulfill({ status: 204 }));
  await page.goto(path);
  await page.locator('[data-consent-choice="reject"]').click();
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
}

const pageHeight = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

for (const { path, width, label, copied } of [
  { path: '/pl/', width: 320, label: 'Kopiuj adres', copied: 'Skopiowano' },
  { path: '/en/', width: 390, label: 'Copy address', copied: 'Copied' },
]) {
  test(`${path} confirms a copied address in the button and moves nothing`, async ({
    page,
    context,
    browserName,
  }) => {
    // Only Chromium asks for this; the others allow copying after a click.
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
    await page.setViewportSize({ width, height: 800 });
    await open(page, path);
    const button = page.getByRole('button', { name: label });
    const size = await button.boundingBox();
    const height = await pageHeight(page);

    await button.click();
    const confirmation = button.getByText(`${copied} ✓`);
    await expect(confirmation).toBeVisible();
    await expect(page.locator('[data-copy-status]')).toHaveText(copied);
    expect(await button.boundingBox()).toEqual(size);
    expect(await pageHeight(page)).toBe(height);

    // The label comes back, so a second copy is confirmed again.
    await expect(confirmation).toBeHidden({ timeout: 4000 });
    await expect(button.getByText(label)).toBeVisible();
    await expect(page.locator('[data-copy-status]')).toBeEmpty();

    // Pasted like a visitor would, because not every browser lets a page read the clipboard.
    await page.evaluate(() => {
      const field = document.createElement('textarea');
      document.body.append(field);
      field.focus();
    });
    await page.keyboard.press('ControlOrMeta+V');
    await expect(page.locator('textarea')).toHaveValue(/^[^@\s]+@datawithnela\.com$/);
  });
}

test('the copy button moves nothing when the script makes it available', async ({ browser }) => {
  const tops: (number | undefined)[] = [];
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({
      javaScriptEnabled,
      viewport: { width: 412, height: 823 },
    });
    const page = await context.newPage();
    await page.goto('/pl/');
    const button = page.locator('[data-copy-email]').first();
    await expect(button).toBeVisible({ visible: javaScriptEnabled });
    tops.push((await page.locator('main > header dl').boundingBox())?.y);
    await context.close();
  }
  expect(tops[0]).toBeDefined();
  expect(tops[1]).toBe(tops[0]);
});

/** The scale of an element while the mouse button is held down on it. */
async function pressedScale(page: Page, target: Locator): Promise<string> {
  await target.hover();
  await page.mouse.down();
  // Browsers start the transition at slightly different moments, so wait for its end.
  await page.waitForTimeout(50);
  const scale = await target.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
    return getComputedStyle(element).scale;
  });
  // Released elsewhere, so the press does not activate the control.
  await page.mouse.move(2, 2);
  await page.mouse.up();
  return scale;
}

test('only main actions give way when pressed, and only with motion allowed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/pl/');
  expect(await pressedScale(page, page.locator('[data-consent-choice="reject"]'))).toBe('0.98');
  await open(page, '/pl/');
  expect(await pressedScale(page, page.locator('[data-button]').first())).toBe('0.98');
  expect(await pressedScale(page, page.locator('[data-theme-toggle]'))).toBe('none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await pressedScale(page, page.locator('[data-button]').first())).toBe('none');
});

test('cards do not lift under the cursor, because they are not links', async ({ page }) => {
  for (const { path, cards } of [
    { path: '/pl/', cards: ['#projects article', '#recommendations figure'] },
    { path: '/pl/lab/', cards: ['#decisions article'] },
  ]) {
    await page.goto(path);
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('[data-consent-banner]')?.remove();
    });
    for (const selector of cards) {
      const card = page.locator(selector).first();
      await card.hover();
      await expect(card).toHaveCSS('translate', 'none');
      await expect(card).toHaveCSS('box-shadow', 'none');
    }
  }
});

test('the 404 page offers a way back and keeps the footer at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/404.html');
  await expect(page.locator('main [data-button]')).toHaveCount(2);
  // The room kept for the banner is released on the next frame after it closes.
  await expect
    .poll(async () => {
      const footer = await page.locator('footer').boundingBox();
      return Math.round((footer?.y ?? 0) + (footer?.height ?? 0));
    })
    .toBe(900);
});

for (const path of ['/pl/', '/en/lab/']) {
  test(`${path} marks links that leave the site`, async ({ page }) => {
    await page.goto(path);
    // Links inside rendered documents (.lab-prose) stay plain text.
    const links = page.locator('main a[href^="http"], footer a[href^="http"]');
    const unmarked = await links.evaluateAll((elements) =>
      elements
        .filter((link) => !link.closest('.lab-prose, .lab-steps'))
        .filter((link) => !link.querySelector('.external-arrow[aria-hidden="true"]'))
        .map((link) => link.outerHTML.slice(0, 120)),
    );
    expect(unmarked).toEqual([]);
    await expect(page.locator('footer .external-arrow')).toHaveCount(1);
  });
}

test('the console greets the curious with one line', async ({ page }) => {
  const lines: string[] = [];
  page.on('console', (message) => {
    // Firefox's own note about localhost, which it adds at a random moment.
    if (!message.text().includes('classified as a bounce tracker')) lines.push(message.text());
  });
  await page.goto('/pl/');
  await page.goto('/en/');
  expect(lines).toHaveLength(2);
  expect(lines[0]).toMatch(/^Cześć!/);
  expect(lines[1]).toMatch(/^Hi!/);
});
