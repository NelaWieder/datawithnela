import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

/**
 * Data contract of the first-party statistics (ADR-0009): the D1 table holds
 * daily counts only, with nothing that could single out a visitor.
 */

const migration = readFileSync(
  new URL('../migrations/0004_create_site_events.sql', import.meta.url),
  'utf8',
);

const columns = (
  /CREATE TABLE site_events \(([\s\S]*?)\) WITHOUT ROWID;/.exec(migration)?.[1] ?? ''
)
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('--') && !line.startsWith('PRIMARY KEY'))
  .map((line) => line.split(/\s+/)[0] ?? '');

test('the table has exactly day, event, path, detail and hits', () => {
  assert.deepEqual(columns, ['day', 'event', 'path', 'detail', 'hits']);
});

test('no field can hold an identifier, an IP address, a user agent or a timestamp', () => {
  const forbidden =
    /id$|ip|user_?agent|^ua$|query|search|referr?er|time|_at$|country|city|session|client/i;
  for (const column of columns) {
    assert.doesNotMatch(column, forbidden, `site_events.${column} is not an aggregate field`);
  }
});
