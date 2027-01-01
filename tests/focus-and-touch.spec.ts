import { expect, test, type Page } from '@playwright/test';

/**
 * What a keyboard and a finger get on the rendered page. axe judges the markup,
 * so it cannot see a focus ring cut off by its container, a focused link that
 * scrolls out of view or a touch area covered by a neighbour.
 */

const PHONE = { width: 390, height: 844 };

/** Opens a page with the banner answered, so it covers nothing. */
async function open(page: Page, path: string): Promise<void> {
  await page.route('**/api/**', (route) => route.fulfill({ status: 204 }));
  await page.goto(path);
  await page.locator('[data-consent-choice="reject"]').click();
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
}

for (const path of [
  '/pl/',
  '/pl/lab/',
  '/pl/lab/zgoda/',
  '/pl/lab/pomiar/',
  '/pl/polityka-prywatnosci/',
  '/404.html',
]) {
  for (const viewport of [PHONE, { width: 1280, height: 800 }]) {
    test(`${path} shows the whole focus ring at ${String(viewport.width)} px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      if (path === '/404.html') await page.goto(path);
      else await open(page, path);
      // One key press, so the browser shows focus the way it does for a keyboard.
      await page.keyboard.press('Tab');

      const clipped = await page.evaluate(() => {
        const found: string[] = [];
        for (const element of document.querySelectorAll<HTMLElement>('a[href], button, summary')) {
          if (!element.checkVisibility()) continue;
          // Brings a card of a sideways list fully into view: this test is about
          // containers that cut the ring off, not about scrolling.
          element.scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'instant' });
          element.focus();
          if (document.activeElement !== element) continue;
          const style = getComputedStyle(element);
          const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
          const box = element.getBoundingClientRect();
          for (let parent = element.parentElement; parent; parent = parent.parentElement) {
            const { overflowX, overflowY } = getComputedStyle(parent);
            if (parent === document.body || (overflowX === 'visible' && overflowY === 'visible'))
              continue;
            const frame = parent.getBoundingClientRect();
            // Half a pixel for rounding.
            if (
              style.outlineStyle === 'none' ||
              box.left - ring < frame.left - 0.5 ||
              box.right + ring > frame.right + 0.5 ||
              box.top - ring < frame.top - 0.5 ||
              box.bottom + ring > frame.bottom + 0.5
            )
              found.push(element.textContent.trim().slice(0, 40));
          }
        }
        return found;
      });
      expect(clipped).toEqual([]);
    });
  }
}

test('a focused link stays in view in the section list on a phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, '/pl/');
  await page.locator('#experience').scrollIntoViewIfNeeded();
  const links = page.locator('[data-section-link]');
  await links.first().focus();

  for (let index = 1; index < (await links.count()); index++) {
    await page.keyboard.press('Tab');
    await expect(links.nth(index)).toBeFocused();
    // A small page scroll makes the list mark the current section again.
    await page.evaluate(async () => {
      window.scrollBy(0, 2);
      for (let frame = 0; frame < 3; frame++)
        await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    await expect(links.nth(index)).toBeInViewport({ ratio: 0.95 });
  }
});

for (const path of [
  '/pl/',
  '/en/',
  '/pl/lab/',
  '/pl/lab/zgoda/',
  '/pl/lab/pomiar/',
  '/pl/polityka-prywatnosci/',
]) {
  test(`${path} has controls with a 44 px touch area on a phone`, async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, path);

    // Counts the pixel rows on which a finger would really hit the control.
    const small = await page.evaluate(() => {
      const controls =
        'header a, header button, [data-section-link], main summary, main button, ' +
        'a:has(+ [data-copy-email]), footer a, footer button';
      const found: string[] = [];
      for (const element of document.querySelectorAll<HTMLElement>(controls)) {
        if (!element.checkVisibility()) continue;
        // Centred sideways too: Firefox does not find the nearest edge of a link
        // with a negative scroll margin, as the ones in the section list have.
        element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const { left, top, width, height } = element.getBoundingClientRect();
        let hit = 0;
        for (let row = -40; row < 40; row++) {
          const target = document.elementFromPoint(left + width / 2, top + height / 2 + row);
          if (target && element.contains(target)) hit++;
        }
        // One row less, because the edges rarely fall on whole pixels.
        if (hit < 43) found.push(`${element.textContent.trim().slice(0, 40)}: ${String(hit)} px`);
      }
      return found;
    });
    expect(small).toEqual([]);
  });
}

test('moving through the sticky bars with the keyboard does not scroll the page', async ({
  page,
}) => {
  await open(page, '/pl/');
  await page.evaluate(() => {
    window.scrollTo(0, 2500);
  });
  const controls = page.locator('body > header :is(a, button), [data-section-link]');
  await controls.first().focus();
  for (let index = 0; index < (await controls.count()); index++) {
    await controls.nth(index).focus();
    expect(await page.evaluate(() => window.scrollY)).toBe(2500);
  }
});

test('the gallery window has its final size before the image arrives', async ({ page }) => {
  await open(page, '/pl/');
  await page.locator('details:has([data-gallery-item]) summary').click();
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  const item = page.locator('[data-gallery-item]').first();
  await page.route(`**${String(await item.getAttribute('href'))}`, async (route) => {
    await held;
    await route.continue();
  });

  await item.click();
  const dialog = page.locator('dialog[open]');
  const before = await dialog.boundingBox();
  release();
  await expect
    .poll(() =>
      page
        .locator('[data-gallery-image]')
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  expect(await dialog.boundingBox()).toEqual(before);
});
