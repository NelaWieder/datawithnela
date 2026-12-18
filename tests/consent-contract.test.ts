import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { consentColumns } from '../worker/consent.ts';

/**
 * Data contract of the consent log (ADR-0003): the D1 table, the API schema
 * and the privacy policy must describe the same fields, and none of them may
 * hold an IP address, a user agent or another browser detail.
 */

const migration = readFileSync(
  new URL('../migrations/0001_create_consent_log.sql', import.meta.url),
  'utf8',
);

function tableColumns(sql: string): string[] {
  const body = /CREATE TABLE consent_log \(([\s\S]*?)\) WITHOUT ROWID;/.exec(sql)?.[1] ?? '';
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('--') && !line.startsWith('PRIMARY KEY'))
    .map((line) => line.split(/\s+/)[0] ?? '');
}

test('the D1 table has exactly the fields the API writes', () => {
  assert.deepEqual(tableColumns(migration).sort(), [...consentColumns].sort());
});

test('no field can hold an IP address, user agent or fingerprint', () => {
  const forbidden = /ip|user_?agent|ua|fingerprint|device|browser|country|city/i;
  for (const column of consentColumns) {
    assert.doesNotMatch(column, forbidden, `consent_log.${column} looks like browser data`);
  }
});
