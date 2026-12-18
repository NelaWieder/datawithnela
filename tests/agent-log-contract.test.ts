import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

/**
 * Data contract of the AI agent log (ADR-0007): the D1 table holds daily
 * counts only, with nothing that could single out a visitor.
 */

const migration = readFileSync(
  new URL('../migrations/0002_create_agent_visits.sql', import.meta.url),
  'utf8',
);

const columns = (
  /CREATE TABLE agent_visits \(([\s\S]*?)\) WITHOUT ROWID;/.exec(migration)?.[1] ?? ''
)
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('--') && !line.startsWith('PRIMARY KEY'))
  .map((line) => line.split(/\s+/)[0] ?? '');

test('the table has exactly day, agent, path and hits', () => {
  assert.deepEqual(columns, ['day', 'agent', 'path', 'hits']);
});

test('no field can hold an IP address, a raw user agent, a query string or a timestamp', () => {
  const forbidden = /ip|user_?agent|^ua$|query|search|referr?er|time|_at$|country|city/i;
  for (const column of columns) {
    assert.doesNotMatch(column, forbidden, `agent_visits.${column} is not an aggregate field`);
  }
});
