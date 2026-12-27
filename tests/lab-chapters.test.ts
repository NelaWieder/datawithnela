import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layOutChapter } from '../src/lib/lab-chapters.ts';

test('an item that opens with a bold label becomes a row', () => {
  assert.deepEqual(
    layOutChapter('<ul>\n<li><strong>Logo.</strong> My <code>idea</code>.</li>\n</ul>'),
    {
      layout: 'points',
      html: '<ul>\n<li class="lab-point"><strong>Logo</strong> <span>My <code>idea</code>.</span></li>\n</ul>',
    },
  );
});

test('a wholly bold paragraph and bold words inside a sentence stay as they are', () => {
  const html = '<p><strong>I decide.</strong></p>\n<p>It is <strong>my</strong> choice.</p>';
  assert.deepEqual(layOutChapter(html), { layout: 'columns', html });
});

test('text followed by a list stands beside it', () => {
  assert.deepEqual(layOutChapter('<p>Five rules:</p><ol><li>One</li></ol>'), {
    layout: 'split',
    html: '<div><p>Five rules:</p></div><ol><li>One</li></ol>',
  });
});
