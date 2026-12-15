/**
 * Generates the CV PDFs from the built site, one per language, and fails when a
 * PDF is longer than two A4 pages (CLAUDE.md, section 9).
 *
 * Run after `astro build`: `npm run pdf`. Output goes to dist/cv/.
 * CHROMIUM_PATH can point to an existing Chromium instead of Playwright's own.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'astro';
import { chromium } from 'playwright';
import { languages } from '../src/i18n/ui.ts';
import { pdfPath } from '../src/lib/pdf.ts';

const MAX_PAGES = 2;

/** Counts page objects. Chromium writes them uncompressed, so this needs no PDF library. */
function countPages(pdf: Buffer): number {
  return pdf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;
}

const server = await preview({ logLevel: 'warn' });
const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const failures: string[] = [];

try {
  const page = await browser.newPage({ colorScheme: 'light' });
  await mkdir('dist/cv', { recursive: true });

  for (const lang of languages) {
    await page.goto(`http://localhost:${String(server.port)}/${lang}/`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    const pdf = await page.pdf({
      format: 'A4',
      preferCSSPageSize: true,
      // Tagged PDF with an outline: readable by screen readers and searchable by ATS.
      tagged: true,
      outline: true,
    });
    const file = `dist${pdfPath(lang)}`;
    await writeFile(file, pdf);

    const pages = countPages(pdf);
    console.log(`${file}: ${String(pages)} page(s), ${String(Math.round(pdf.length / 1024))} kB`);
    if (pages === 0 || pages > MAX_PAGES) {
      failures.push(`${file} has ${String(pages)} pages; expected 1 to ${String(MAX_PAGES)}.`);
    }
  }
} finally {
  await browser.close();
  await server.stop();
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
