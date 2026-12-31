import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { findEmbeds } from './embeds';

/**
 * No embedded content from other companies (ADR-0017). tests/privacy.spec.ts
 * looks for it on every page. This file checks the two safeguards themselves:
 * the scanner sees what it should, and the browser refuses an embed that got
 * past the review, for example one added in Google Tag Manager.
 */

const SITE = 'https://site.test/';
const VIDEO = 'https://www.youtube-nocookie.com/embed/example';

/** Serves one page with the given HTML and headers. Nothing reaches the network. */
async function serve(page: Page, body: string, headers: Record<string, string> = {}) {
  const contacted: string[] = [];
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url === SITE) {
      await route.fulfill({ contentType: 'text/html', headers, body });
      return;
    }
    contacted.push(url);
    await route.fulfill({ contentType: 'text/html', body: '' });
  });
  await page.goto(SITE, { waitUntil: 'networkidle' });
  return contacted;
}

const embeds = {
  'a lazy video': `<div style="height:20000px"></div><iframe loading="lazy" src="${VIDEO}"></iframe>`,
  'a map script': '<script src="https://maps.googleapis.com/maps/api/js"></script>',
  'a remote font stylesheet':
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">',
  'a remote font in CSS':
    '<style>@font-face{font-family:X;src:url(https://fonts.gstatic.com/x.woff2)}</style>',
  'an early connection': '<link rel="preconnect" href="https://fonts.gstatic.com">',
  'a tracking pixel': '<img src="//pixel.example/p.gif" alt="">',
  'a second image size': '<img srcset="/a.png 1x, https://cdn.example/b.png 2x" alt="">',
};

for (const [name, html] of Object.entries(embeds)) {
  test(`the scanner finds ${name}`, async ({ page }) => {
    await serve(page, html);
    expect(await findEmbeds(page)).toHaveLength(1);
  });
}

test('the scanner accepts plain links and the site’s own files', async ({ page }) => {
  await serve(
    page,
    `<link rel="canonical" href="https://datawithnela.com/pl/">
     <a href="https://www.youtube.com/watch?v=example">Film</a>
     <img src="/photo.avif" alt=""><script src="/theme.js"></script>`,
  );
  expect(await findEmbeds(page)).toEqual([]);
});

test('the browser refuses a frame or a video from another company', async ({ page }) => {
  const policy = /^\s*Content-Security-Policy:\s*(.+)$/m.exec(
    readFileSync('public/_headers', 'utf8'),
  )?.[1];
  const html = `<iframe src="${VIDEO}"></iframe><video src="https://video.example/a.mp4" preload="auto"></video>`;

  // Without the policy both are contacted, so the check below proves something.
  expect(await serve(page, html)).toHaveLength(2);
  await page.unrouteAll();
  expect(await serve(page, html, { 'Content-Security-Policy': policy ?? '' })).toEqual([]);
});
