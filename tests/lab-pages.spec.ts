import { expect, test } from '@playwright/test';

/** The start page of the Lab and the four topic pages below it (ADR-0016). */

const topics = [
  { pl: '/pl/lab/zgoda/', en: '/en/lab/consent/' },
  { pl: '/pl/lab/pomiar/', en: '/en/lab/measurement/' },
  { pl: '/pl/lab/ux/', en: '/en/lab/ux/' },
  { pl: '/pl/lab/ai/', en: '/en/lab/ai/' },
];

for (const lang of ['pl', 'en'] as const) {
  test(`the ${lang} start page leads through every topic and back`, async ({ page }) => {
    const start = `/${lang}/lab/`;
    await page.goto(start);
    const cards = page.locator('main section li a');
    expect(
      await cards.evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
    ).toEqual(topics.map((topic) => topic[lang]));

    // Each topic ends with a link to the next one, the last with one to the start.
    await cards.first().click();
    for (const topic of [...topics.slice(1).map((next) => next[lang]), start]) {
      await page.locator('main > p a').click();
      await expect(page).toHaveURL(topic);
    }
  });
}

test('every topic opens with the result its card shows, and two more', async ({ page }) => {
  await page.goto('/pl/lab/');
  const titles = await page.locator('main section li h3').allTextContents();
  for (const [index, topic] of topics.entries()) {
    await page.goto(topic.pl);
    await expect(page.locator('h1')).toHaveText(titles[index]?.trim() ?? '');
    await expect(page.locator('main section').first().locator('article')).toHaveCount(3);
  }
});

test('both menus say where the visitor is, and the language switch keeps the topic', async ({
  page,
}) => {
  for (const topic of topics) {
    await page.goto(topic.pl);
    await expect(page.locator('header nav a[aria-current]')).toHaveText('Lab');
    await expect(page.locator('main nav a[aria-current="page"]')).toHaveAttribute('href', topic.pl);
    await expect(page.locator('[data-language-switch="en"]')).toHaveAttribute('href', topic.en);
  }
});

test('the Lab menu fits a narrow phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/pl/lab/', '/en/lab/']) {
    await page.goto(path);
    const hidden = await page
      .locator('main nav ul')
      .evaluate((list) => list.scrollWidth - list.clientWidth);
    expect(hidden, path).toBe(0);
  }
});
