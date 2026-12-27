import { expect, test, type Page } from '@playwright/test';

/**
 * Comfortable reading on a wide screen: at most 75 characters in a line and at
 * least 1.6 line height for running text. Measured on the rendered lines,
 * because a width in `ch` says little: in Inter an average letter is much
 * narrower than the "0" that defines the unit.
 */

const MAX_CHARACTERS = 75;
const MIN_LINE_HEIGHT = 1.6;

/** Running text: paragraphs, list items and definitions of three lines or more. */
async function readingText(page: Page) {
  return page.evaluate(() => {
    for (const details of document.querySelectorAll('details')) details.open = true;
    const result: { text: string; longest: number; lineHeight: number }[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('main :is(p, li, dd)')) {
      const nested = element.querySelector('p, li, dd, ul, ol, dl, figure, details');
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

for (const path of [
  '/pl/',
  '/en/',
  '/pl/lab/',
  '/en/lab/',
  '/pl/polityka-prywatnosci/',
  '/en/privacy-policy/',
]) {
  test(`${path} keeps running text comfortable to read on a wide screen`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    const texts = await readingText(page);
    expect(texts.length).toBeGreaterThan(3);
    expect(texts.filter(({ longest }) => longest > MAX_CHARACTERS)).toEqual([]);
    expect(texts.filter(({ lineHeight }) => lineHeight < MIN_LINE_HEIGHT)).toEqual([]);
  });
}
