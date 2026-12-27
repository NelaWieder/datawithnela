import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';
import { select } from '../src/cv/select.ts';

const entries = [{ id: 'usability' }, { id: 'campaigns' }, { id: 'specifications' }];

test('a CV document gets the facts it asks for, in its own order', () => {
  assert.deepEqual(select(entries, ['campaigns', 'usability'], 'highlight'), [
    { id: 'campaigns' },
    { id: 'usability' },
  ]);
});

test('an unknown or repeated id stops the build', () => {
  assert.throws(() => select(entries, ['usabilty'], 'highlight'), /"usabilty", which does not/);
  assert.throws(() => select(entries, ['campaigns', 'campaigns'], 'highlight'), /twice/);
});

test('the quote in the base CV is a verbatim part of the recommendation', async () => {
  const load = async (name: string) =>
    parse(await readFile(`src/content/${name}.yaml`, 'utf8')) as unknown;
  const cv = (await load('cv/base')) as { principles: { text: Record<'pl' | 'en', string> }[] };
  const recommendations = (await load('recommendations')) as Record<
    string,
    { quote: Record<'pl' | 'en', string> }
  >;
  const quotes = cv.principles.flatMap(({ text }) =>
    (['pl', 'en'] as const).flatMap((lang) => {
      const quote = /^[„“](.+)”/.exec(text[lang])?.[1];
      return quote ? [{ lang, quote }] : [];
    }),
  );
  assert.equal(quotes.length, 2);
  for (const { lang, quote } of quotes) {
    assert.ok(
      Object.values(recommendations).some((entry) => entry.quote[lang].includes(quote)),
      quote,
    );
  }
});

test('the public base CV has no phone number or photo, and versions for offers stay out of Git', async () => {
  const base = parse(await readFile('src/content/cv/base.yaml', 'utf8')) as { photo: string[] };
  assert.ok(!('phone' in base));
  assert.deepEqual(base.photo, []);
  // Exits with an error, and so fails the test, when the path is not ignored.
  execFileSync('git', ['check-ignore', '--quiet', 'cv-private/example.yaml']);
});

test('the base CV stays light enough to skim', async () => {
  const base = parse(await readFile('src/content/cv/base.yaml', 'utf8')) as {
    experience: Record<string, string[]>;
    certificates: string[];
  };
  for (const [job, highlights] of Object.entries(base.experience)) {
    assert.ok(highlights.length <= 5, `${job} has more than five bullets`);
  }
  assert.ok(base.certificates.length <= 6);
});
