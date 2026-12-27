import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bindOneLetterWords, correctPolishPage } from '../src/lib/polish-typography.ts';

const page = (body: string, lang = 'pl') =>
  `<!doctype html><html lang="${lang}"><head><title>Dane i ludzie</title></head><body>${body}</body></html>`;

test('a one-letter word stays with the next word, also several in a row', () => {
  assert.equal(bindOneLetterWords('dane i ludzie'), 'dane i\u00a0ludzie');
  assert.equal(bindOneLetterWords('i w domu'), 'i\u00a0w\u00a0domu');
  assert.equal(
    bindOneLetterWords('Z danych (w tym\n  z GA4)'),
    'Z\u00a0danych (w\u00a0tym\n  z\u00a0GA4)',
  );
});

test('longer words and letters inside them do not change', () => {
  for (const text of ['na dane', 'mama ma', 'Matomo i', 'ID a', 'ósma']) {
    assert.equal(bindOneLetterWords(text), text);
  }
});

test('only the visible text of a Polish page changes', () => {
  assert.equal(
    correctPolishPage(page('<p title="a i b">w <b>domu</b> i <code>a i b</code></p>')),
    page('<p title="a i b">w\u00a0<b>domu</b> i\u00a0<code>a i b</code></p>'),
  );
  const script = page('<script>const w = "a i b > c";</script><p class="[&>a]:x">x</p>');
  assert.equal(correctPolishPage(script), script);
  const english = page('<p>I have a cat</p>', 'en');
  assert.equal(correctPolishPage(english), english);
});
