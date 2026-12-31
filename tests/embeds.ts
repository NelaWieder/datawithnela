import type { Page } from '@playwright/test';

/**
 * Finds embedded content from other companies (ADR-0017). Watching requests is
 * not enough: a lazy iframe loads nothing until someone scrolls to it, and a
 * `preconnect` hint opens a connection that Playwright does not report.
 *
 * Returns one line per finding. Frames and plugins are reported even when they
 * point to the site itself, because it has no use for them. Plain links are
 * fine: they contact the other site only when the visitor clicks.
 */
export async function findEmbeds(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    const isForeign = (address: string) => {
      const url = new URL(address, document.baseURI);
      return /^(https?|wss?):$/.test(url.protocol) && url.origin !== location.origin;
    };
    const describe = (element: Element, address: string) =>
      `<${element.localName}> ${address || '(no address)'}`;

    for (const frame of document.querySelectorAll('iframe, frame, object, embed, portal')) {
      found.push(describe(frame, frame.getAttribute('src') ?? frame.getAttribute('data') ?? ''));
    }

    // <link> elements that make the browser connect; canonical and hreflang do not.
    const connecting =
      /\b(stylesheet|icon|apple-touch-icon|manifest|preload|modulepreload|prefetch|preconnect|dns-prefetch|prerender)\b/;
    for (const link of document.querySelectorAll('link[href]')) {
      const address = link.getAttribute('href') ?? '';
      if (connecting.test(link.getAttribute('rel') ?? '') && isForeign(address)) {
        found.push(describe(link, address));
      }
    }

    const sources = 'script, img, source, video, audio, track, input, image, use';
    for (const element of document.querySelectorAll(sources)) {
      const srcset = (element.getAttribute('srcset') ?? '')
        .split(/,\s+/)
        .map((candidate) => candidate.trim().split(/\s+/)[0] ?? '');
      const addresses = ['src', 'poster', 'href', 'xlink:href'].map(
        (name) => element.getAttribute(name) ?? '',
      );
      for (const address of [...addresses, ...srcset]) {
        if (address && isForeign(address)) found.push(describe(element, address));
      }
    }

    // Fonts, images and imports in CSS, also in rules that no element uses yet.
    const styles = [...document.styleSheets]
      .filter((sheet) => !sheet.href || !isForeign(sheet.href))
      .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText));
    const inline = [...document.querySelectorAll('[style]')].map(
      (element) => element.getAttribute('style') ?? '',
    );
    for (const css of [...styles, ...inline]) {
      for (const [, address = ''] of css.matchAll(/url\(\s*["']?([^"')]+)/g)) {
        if (isForeign(address)) found.push(`CSS ${address}`);
      }
    }
    return found;
  });
}

/** Opens every collapsed panel and scrolls to the end, so lazy content has a reason to load. */
export async function revealEverything(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (const panel of document.querySelectorAll('details')) panel.open = true;
    for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
  await page.waitForLoadState('networkidle');
}
