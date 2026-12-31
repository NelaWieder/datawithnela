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

test('with motion on, every section ends fully visible once scrolled into view', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/pl/');
  const sections = page.locator('[data-reveal]');
  for (const section of await sections.all()) {
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveCSS('opacity', '1');
  }
});

// A tiny duration instead of none left text black on black in Safari's engine.
test('with less motion no element has a transition or an animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pl/');
  const moving = await page.evaluate(() =>
    [...document.querySelectorAll('*')]
      .filter((element) => {
        const { transitionDuration, animationName } = getComputedStyle(element);
        return parseFloat(transitionDuration) > 0 || animationName !== 'none';
      })
      .map((element) => element.outerHTML.slice(0, 80)),
  );
  expect(moving).toEqual([]);
});

test('without JavaScript the reveal hides nothing', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/pl/');
  for (const section of await page.locator('[data-reveal]').all()) {
    await expect(section).toHaveCSS('opacity', '1');
  }
  await context.close();
});

test('the gallery preview is accessible when open', async ({ page }) => {
  await page.goto('/en/');
  await page.locator('details:has([data-gallery-item]) summary').click();
  await page.locator('[data-gallery-item]').first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();

  const { violations } = await new AxeBuilder({ page })
    .include('dialog[open]')
    .withTags(tags)
    .analyze();

  expect(violations).toEqual([]);
});

test('moving through the gallery reads out what the next screenshot shows', async ({ page }) => {
  await page.goto('/en/');
  await page.locator('details:has([data-gallery-item]) summary').click();
  await page.locator('[data-gallery-item]').first().click();
  await page.keyboard.press('ArrowRight');

  const announced = page.locator('dialog[open] [aria-live="polite"][aria-atomic="true"]');
  await expect(announced).toContainText('Life expectancy and poverty');
  await expect(announced).toContainText('2 of 6');
});

test('an expanded architecture decision is accessible', async ({ page }) => {
  await page.goto('/en/lab/');
  const record = page.locator('article[id^="adr-"] details').first();
  await record.locator('summary').click();
  await expect(record).toHaveAttribute('open');

  const { violations } = await new AxeBuilder({ page }).include('main').withTags(tags).analyze();

  expect(violations).toEqual([]);
});

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test(`the expanded case study is accessible at ${String(viewport.width)}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/pl/lab/');
    const chapters = page.locator('#case-study details');
    for (const chapter of await chapters.all()) {
      await chapter.locator('summary').click();
      await expect(chapter).toHaveAttribute('open');
    }

    const { violations } = await new AxeBuilder({ page }).include('main').withTags(tags).analyze();

    expect(violations).toEqual([]);
  });
}

// Below 768 px the policy tables turn into cards and the contents fold away.
test('the privacy policy is accessible on a phone, with the contents open', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/pl/polityka-prywatnosci/');
  const contents = page.locator('nav details:has(a[href="#summary"])');
  await contents.locator('summary').click();
  await expect(contents).toHaveAttribute('open');
  await expect(page.getByRole('table')).toHaveCount(2);
  await expect(page.getByRole('columnheader')).toHaveCount(9);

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

// WCAG 1.4.12 Text Spacing: the values a visitor's style sheet may apply.
const textSpacing = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important } p { margin-bottom: 2em !important }`;

for (const path of pages) {
  test(`${path} reflows at 320 px, also with increased text spacing`, async ({ page }) => {
    // 320 CSS px is a 1280 px window zoomed to 400% (WCAG 1.4.10 Reflow).
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    const scrollsSideways = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
    expect(await scrollsSideways()).toBe(false);

    await page.addStyleTag({ content: textSpacing });
    expect(await scrollsSideways()).toBe(false);
  });
}

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
  // A phone held sideways, and a 1280x1024 window zoomed to 400%.
  { width: 667, height: 375 },
  { width: 320, height: 256 },
]) {
  test(`keyboard focus is never hidden at ${String(viewport.width)}x${String(viewport.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/pl/');
    const banner = page.locator('[data-consent-banner]');
    await expect(banner).toBeVisible();

    // Tab through the page with the banner open; WCAG 2.4.11 Focus Not Obscured.
    // The element is hidden when no point of it is on top: the banner, the
    // header and the section list can each cover a part.
    for (let step = 0; step < 120; step++) {
      await page.keyboard.press('Tab');
      // Polled, because Safari's engine scrolls to the element a moment after focusing it.
      const covered = () =>
        page.evaluate(() => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          const { left, top, width, height } = element.getBoundingClientRect();
          const steps = [0.1, 0.3, 0.5, 0.7, 0.9];
          const visible = steps.some((x) =>
            steps.some((y) => {
              const hit = document.elementFromPoint(left + width * x, top + height * y);
              return hit !== null && element.contains(hit);
            }),
          );
          return visible ? null : element.outerHTML.slice(0, 80);
        });
      await expect.poll(covered, 'the focused element is covered').toBeNull();
    }
  });
}

for (const path of ['/pl/', '/en/']) {
  for (const { width, height, visible } of [
    { width: 390, height: 844, visible: ['h1', '[data-hero-role]'] },
    { width: 375, height: 667, visible: ['h1', '[data-hero-role]'] },
    { width: 360, height: 740, visible: ['h1', '[data-hero-role]'] },
    // The narrowest phones have room for the name only.
    { width: 320, height: 640, visible: ['h1'] },
  ]) {
    test(`${path} shows who the CV is about above the banner at ${String(width)}x${String(height)}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const banner = page.locator('[data-consent-banner]');
      await expect(banner).toBeVisible();
      const bannerTop = (await banner.boundingBox())?.y ?? 0;

      for (const selector of visible) {
        const box = await page.locator(selector).boundingBox();
        expect((box?.y ?? Infinity) + (box?.height ?? 0)).toBeLessThanOrEqual(bannerTop);
      }
    });
  }
}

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

test('banner buttons and tabs react to touch over 44 px of height', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/pl/');
  await expect(page.locator('[data-consent-banner]')).toBeVisible();
  const controls = page.locator('[data-consent-banner] button:visible');
  await expect(controls).toHaveCount(5);

  // Asks the browser what a finger would hit on every pixel row around the
  // centre, so an area that is clipped or covered fails too.
  const heights = await controls.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const rows = Array.from({ length: 80 }, (_, row) => top + height / 2 - 40 + row);
      const hit = rows.filter(
        (y) => document.elementFromPoint(left + width / 2, y) === element,
      ).length;
      return { text: element.textContent.trim(), hit };
    }),
  );
  for (const { text, hit } of heights) {
    // One row less, because the edges rarely fall on whole pixels.
    expect(hit, `"${text}" is too small to tap`).toBeGreaterThanOrEqual(43);
  }
});
