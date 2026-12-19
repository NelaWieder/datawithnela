import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { consentColumns } from '../worker/consent.ts';

/**
 * Data contract of the consent log (ADR-0003): the D1 table, the API schema
 * and the privacy policy must describe the same fields, and none of them may
 * hold an IP address, a user agent or another browser detail.
 */

const migrations = readdirSync(new URL('../migrations/', import.meta.url))
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));

/** Columns of consent_log after every migration: CREATE TABLE plus ADD COLUMN. */
function tableColumns(sqls: string[]): string[] {
  const columns: string[] = [];
  for (const sql of sqls) {
    const body = /CREATE TABLE consent_log \(([\s\S]*?)\) WITHOUT ROWID;/.exec(sql)?.[1] ?? '';
    columns.push(
      ...body
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('--') && !line.startsWith('PRIMARY KEY'))
        .map((line) => line.split(/\s+/)[0] ?? ''),
    );
    for (const match of sql.matchAll(/ALTER TABLE consent_log\s+ADD COLUMN (\w+)/g)) {
      if (match[1]) columns.push(match[1]);
    }
  }
  return columns;
}

test('the D1 table has exactly the fields the API writes', () => {
  assert.deepEqual(tableColumns(migrations).sort(), [...consentColumns].sort());
});

test('no field can hold an IP address, user agent or fingerprint', () => {
  const forbidden = /ip|user_?agent|ua|fingerprint|device|browser|country|city/i;
  for (const column of consentColumns) {
    assert.doesNotMatch(column, forbidden, `consent_log.${column} looks like browser data`);
  }
});
