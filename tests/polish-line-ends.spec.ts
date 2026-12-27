import { expect, test } from '@playwright/test';
import { pagePaths } from '../src/i18n/ui';

// Measured on the rendered lines, with every section open, at three widths.
for (const path of pagePaths.filter((path) => path.startsWith('/pl/'))) {
  test(`${path} never ends a line with a one-letter word`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('[data-consent-banner]')).toBeVisible();
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.evaluate(() => {
        for (const details of document.querySelectorAll('details')) details.open = true;
        const result: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        const topOf = (node: Node, index: number): number | undefined => {
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          return range.getClientRects()[0]?.top;
        };
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const parent = node.parentElement;
          if (!parent?.checkVisibility() || parent.closest('code, script')) continue;
          const text = node.textContent ?? '';
          for (const match of text.matchAll(/(?<=^|[\s(„])[aiouwz]\s+(?=\S)/giu)) {
            const letter = topOf(node, match.index);
            const next = topOf(node, match.index + match[0].length);
            if (letter !== undefined && next !== undefined && next - letter > 8)
              result.push(text.slice(Math.max(0, match.index - 20), match.index + 12));
          }
        }
        return result;
      });
      expect(found, `at ${String(width)} px`).toEqual([]);
    }
  });
}
