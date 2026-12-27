/**
 * Draws the icon files made from public/favicon.svg:
 * - favicon.ico (48 px): Google Search does not read SVG icons
 *   (https://developers.google.com/search/docs/appearance/favicon-in-search),
 *   and neither does Safari before version 26,
 * - apple-touch-icon.png (180 px): the icon of a page saved to a phone's home screen.
 *
 * The files are committed to public/ because they change only when the logo does.
 * Run after changing the logo: `npm run icons`.
 * CHROMIUM_PATH can point to an existing Chromium instead of Playwright's own.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const svg = readFileSync('public/favicon.svg', 'utf8');

/** An ICO file with one PNG image inside: a 6-byte header, one 16-byte entry, the PNG. */
function ico(png: Buffer, size: number): Buffer {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // number of images
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10); // colour planes
  header.writeUInt16LE(32, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(header.length, 18); // where the image starts
  return Buffer.concat([header, png]);
}

const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
try {
  const page = await browser.newPage();
  const draw = async (size: number, source: string): Promise<Buffer> => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>body { margin: 0 } svg { display: block; width: ${String(size)}px }</style>${source}`,
    );
    return page.screenshot({ omitBackground: true });
  };
  writeFileSync('public/favicon.ico', ico(await draw(48, svg), 48));
  // iOS rounds the corners itself and paints transparent ones black, so the square is full.
  writeFileSync('public/apple-touch-icon.png', await draw(180, svg.replace(' rx="6"', '')));
} finally {
  await browser.close();
}
