import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layOutChapter, splitStory } from '../src/lib/lab-chapters.ts';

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

test('a story opens with a table and lists the headings of the sections after it', () => {
  const story = splitStory(
    '<h2 id="a">At a glance</h2><table></table><h2 id="b">First</h2><p>x</p><h2 id="c">Second</h2><p>y</p>',
  );
  assert.deepEqual(story.opening, { heading: 'At a glance', html: '<table></table>' });
  assert.deepEqual(story.headings, ['First', 'Second']);
  assert.ok(story.html.startsWith('<h2 id="b">'));
  assert.throws(() => splitStory('<h2>No table</h2><p>x</p><h2>Next</h2>'));
});
