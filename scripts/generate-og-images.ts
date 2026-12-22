/**
 * Draws the link preview images (Open Graph, 1200 × 630 px) shown when a page is
 * shared on LinkedIn, X or in a messenger, one per language, from the texts in
 * src/content/profile.yaml. The images are committed to public/og/ because they
 * change only when the profile does.
 *
 * Run after changing the name, headline, tagline or logo: `npm run og`.
 * CHROMIUM_PATH can point to an existing Chromium instead of Playwright's own.
 */
import { readFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { parse } from 'yaml';
import { languages, type Lang } from '../src/i18n/ui.ts';

interface Profile {
  name: string;
  headline: Record<Lang, string>;
  tagline: Record<Lang, string>;
}

const { main: profile } = parse(readFileSync('src/content/profile.yaml', 'utf8')) as {
  main: Profile;
};

const font = (file: string): string =>
  `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${file}`).toString('base64')}`;

// The same unicode ranges as the @fontsource packages: basic Latin, then Polish letters.
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122';
const LATIN_EXT =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+2C60-2C7F,U+A720-A7FF';

// The same mark as in the site header, so the logo is drawn in one place only.
function readLogo(): string {
  const file = 'src/components/LogoMark.astro';
  const svg = /<svg[\s\S]*<\/svg>/.exec(readFileSync(file, 'utf8'))?.[0];
  if (!svg) throw new Error(`No <svg> found in ${file}`);
  return svg.replace('class={className}', 'class="logo"');
}
const logo = readLogo();

const escape = (text: string): string =>
  text.replace(/[&<>"]/g, (char) => `&#${String(char.charCodeAt(0))};`);

function html(lang: Lang): string {
  return `<!doctype html>
<html lang="${lang}">
<style>
  @font-face { font-family: 'Source Serif'; font-weight: 200 900; src: url(${font('source-serif-4/files/source-serif-4-latin-ext-wght-normal.woff2')}); unicode-range: ${LATIN_EXT}; }
  @font-face { font-family: 'Source Serif'; font-weight: 200 900; src: url(${font('source-serif-4/files/source-serif-4-latin-wght-normal.woff2')}); unicode-range: ${LATIN}; }
  @font-face { font-family: 'Inter'; font-weight: 100 900; src: url(${font('inter/files/inter-latin-ext-wght-normal.woff2')}); unicode-range: ${LATIN_EXT}; }
  @font-face { font-family: 'Inter'; font-weight: 100 900; src: url(${font('inter/files/inter-latin-wght-normal.woff2')}); unicode-range: ${LATIN}; }
  body { margin: 0; width: 1200px; height: 630px; background: #f7f6f2; color: #1c2522;
         font-family: 'Inter'; display: flex; flex-direction: column; justify-content: space-between;
         box-sizing: border-box; padding: 72px 88px; border-left: 24px solid #2d5a4c; }
  .tagline { font-family: 'Source Serif'; font-weight: 600; font-size: 84px; line-height: 1.05; margin: 0; }
  .name { font-size: 44px; font-weight: 600; margin: 0 0 12px; }
  .headline { font-size: 30px; color: #2d5a4c; margin: 0; }
  .domain { font-size: 34px; font-weight: 600; font-family: 'Source Serif'; margin: 0;
            display: flex; align-items: center; gap: 18px; }
  .logo { width: 52px; height: 52px; }
  .fill-accent { fill: #2d5a4c; }
</style>
<body>
  <p class="tagline">${escape(profile.tagline[lang])}</p>
  <div>
    <p class="name">${escape(profile.name)}</p>
    <p class="headline">${escape(profile.headline[lang])}</p>
  </div>
  <p class="domain">${logo}datawithnela.com</p>
</body>
</html>`;
}

const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await mkdir('public/og', { recursive: true });
  for (const lang of languages) {
    await page.setContent(html(lang), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/og/datawithnela-${lang}.png` });
    console.log(`public/og/datawithnela-${lang}.png`);
  }
} finally {
  await browser.close();
}
