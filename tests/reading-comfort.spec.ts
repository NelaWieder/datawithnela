import { expect, test, type Page } from '@playwright/test';
import { pagePaths } from '../src/i18n/ui';

/**
 * Comfortable reading on a wide screen: at most 110 characters in a line and at
 * least 1.6 line height for running text, with no half-empty panels. Measured on the rendered lines,
 * because a width in `ch` says little: in Inter an average letter is much
 * narrower than the "0" that defines the unit.
 */

const MAX_CHARACTERS = 110;
const MIN_LINE_HEIGHT = 1.6;

/** Running text: paragraphs, list items and definitions of three lines or more. */
async function readingText(page: Page) {
  return page.evaluate(() => {
    for (const details of document.querySelectorAll('details')) details.open = true;
    const result: { text: string; longest: number; lineHeight: number }[] = [];
    for (const element of document.querySelectorAll<HTMLElement>(
      'main :is(p, li, dd, .lab-point > span)',
    )) {
      const nested = element.querySelector(
        'p, li, dd, ul, ol, dl, figure, details, .lab-point > span',
      );
      const { fontSize, lineHeight, fontFamily } = getComputedStyle(element);
      // Labels, notes and quotes in the display face follow their own rhythm.
      if (nested || !element.checkVisibility() || parseFloat(fontSize) < 16) continue;
      if (fontFamily.startsWith('"Source Serif')) continue;

      // Counts the characters of every rendered line.
      const lines = new Map<number, number>();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const step = parseFloat(lineHeight);
      const { top } = element.getBoundingClientRect();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (let index = 0; index < (node.textContent ?? '').length; index++) {
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          const box = range.getBoundingClientRect();
          if (box.width === 0) continue;
          const line = Math.floor((box.top + box.height / 2 - top) / step);
          lines.set(line, (lines.get(line) ?? 0) + 1);
        }
      }
      if (lines.size < 3) continue;
      result.push({
        text: element.textContent.trim().slice(0, 50),
        longest: Math.max(...lines.values()),
        lineHeight: Math.round((step / parseFloat(fontSize)) * 100) / 100,
      });
    }
    return result;
  });
}

for (const path of pagePaths) {
  test(`${path} keeps running text comfortable to read on a wide screen`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    const texts = await readingText(page);
    // Proves that the check found text. The Lab start page is short on purpose.
    expect(texts.length).toBeGreaterThan(path.endsWith('/lab/') ? 0 : 3);
    expect(texts.filter(({ longest }) => longest > MAX_CHARACTERS)).toEqual([]);
    expect(texts.filter(({ lineHeight }) => lineHeight < MIN_LINE_HEIGHT)).toEqual([]);
  });
}

for (const path of [
  '/pl/lab/zgoda/',
  '/en/lab/consent/',
  '/pl/lab/ux/',
  '/pl/lab/ai/',
  '/en/lab/ai/',
]) {
  test(`${path} fills its panels instead of leaving half of them empty`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const filled = await page.evaluate(() => {
      for (const details of document.querySelectorAll('details')) details.open = true;
      const panels = document.querySelectorAll(':is(.lab-points, .lab-split, .lab-columns)');
      return [...panels].map((panel) => {
        const box = panel.getBoundingClientRect();
        const range = document.createRange();
        const texts = [...panel.querySelectorAll('p, li, td, .lab-point > span')];
        const farthest = Math.max(
          ...texts.flatMap((text) => {
            range.selectNodeContents(text);
            return [...range.getClientRects()].map((rect) => rect.right);
          }),
        );
        return farthest - box.left > box.width * 0.8;
      });
    });
    expect(filled.length).toBeGreaterThan(3);
    expect(filled).not.toContain(false);
  });
}

test('a phone keeps labels above their text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/pl/lab/ai/');
  await page
    .locator('#ai details')
    .first()
    .evaluate((details) => {
      (details as HTMLDetailsElement).open = true;
    });
  const point = page.locator('#ai .lab-point').first();
  const label = await point.locator('> strong').boundingBox();
  const text = await point.locator('> span').boundingBox();
  expect(text?.y).toBeGreaterThanOrEqual((label?.y ?? 0) + (label?.height ?? 0));
});
