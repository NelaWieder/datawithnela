/**
 * Prints the CV documents (src/cv/, ADR-0015) to PDF and fails when one is longer
 * than two A4 pages or contains a font that prints badly (CLAUDE.md, section 9).
 *
 *   npm run pdf              the base CV, to dist/cv/; run it after `astro build`
 *   npm run pdf -- <name>    the version in cv-private/<name>.yaml, to cv-private/<name>/
 *
 * CHROMIUM_PATH can point to an existing Chromium instead of Playwright's own.
 */
import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { build, preview } from 'astro';
import { chromium } from 'playwright';
import { languages } from '../src/i18n/ui.ts';
import { pdfPath } from '../src/lib/pdf.ts';

const MAX_PAGES = 2;
const configFile = './astro.cv.config.mjs';

const version = process.argv[2] ?? 'base';
if (version !== 'base') await access(`cv-private/${version}.yaml`);
const outputFolder = version === 'base' ? 'dist/cv' : `cv-private/${version}`;

/** Counts page objects. Chromium writes them uncompressed, so this needs no PDF library. */
function countPages(pdf: Buffer): number {
  return pdf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;
}

/**
 * True when a letter is drawn from several glyphs, such as "ś" from "s" and an accent.
 * Chromium marks those with ActualText, which many text readers ignore: they would
 * read the heading "Doświadczenie" as "Doś wiadczenie" (see src/cv/document.css).
 */
function hasSplitLetters(pdf: Buffer): boolean {
  const text = pdf.toString('latin1');
  return [...text.matchAll(/\/FlateDecode[^>]*>>\s*stream\r?\n/g)].some((match) => {
    const start = match.index + match[0].length;
    const stream = pdf.subarray(start, text.indexOf('endstream', start));
    const marked = inflateSync(stream)
      .toString('latin1')
      .matchAll(/ActualText <FEFF(\w{4})/g);
    // An apostrophe is marked too, but it reads correctly.
    return [...marked].some(([, code = '']) =>
      /\p{L}/u.test(String.fromCharCode(parseInt(code, 16))),
    );
  });
}

await build({ configFile, logLevel: 'warn' });
const server = await preview({ configFile, logLevel: 'warn' });
const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({
  // Headless Chromium otherwise rounds letter widths to the screen's pixels, so the
  // same text takes more lines in one build of the browser than in another.
  args: ['--font-render-hinting=none'],
  ...(executablePath ? { executablePath } : {}),
});
const failures: string[] = [];

try {
  const page = await browser.newPage({ colorScheme: 'light' });
  await mkdir(outputFolder, { recursive: true });

  for (const lang of languages) {
    const response = await page.goto(
      `http://localhost:${String(server.port)}/cv/${version}/${lang}/`,
      { waitUntil: 'load' },
    );
    if (!response?.ok()) throw new Error(`The CV document ${version}/${lang} was not built.`);
    await page.evaluate(() => document.fonts.ready);

    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      // Tagged PDF with an outline: readable by screen readers and searchable by ATS.
      tagged: true,
      outline: true,
    });
    const file = path.join(outputFolder, path.basename(pdfPath(lang)));
    await writeFile(file, pdf);

    const pages = countPages(pdf);
    console.log(`${file}: ${String(pages)} page(s), ${String(Math.round(pdf.length / 1024))} kB`);
    if (pages === 0 || pages > MAX_PAGES) {
      failures.push(`${file} has ${String(pages)} pages; expected 1 to ${String(MAX_PAGES)}.`);
    }
    // Chromium turns some web fonts into Type 3 drawings, which look rough in several
    // PDF readers. The document's static fonts avoid that; this keeps it so.
    if (pdf.includes('/Type3')) failures.push(`${file} contains a Type 3 font.`);
    if (hasSplitLetters(pdf)) failures.push(`${file} has letters that text readers split.`);
  }
} finally {
  await browser.close();
  await server.stop();
  await rm('.cv-build', { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
