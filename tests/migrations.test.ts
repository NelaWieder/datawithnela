import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

/**
 * A Worker rollback restores older code but never an older database
 * (docs/operations.md). Migrations therefore only add, so the previous release
 * always runs on the current schema. Removing something is a separate, later
 * "contract" step that must say so in a `-- contract:` comment.
 */

const DESTRUCTIVE: readonly [RegExp, string][] = [
  [/\bDROP\s+(TABLE|INDEX|VIEW|TRIGGER|COLUMN)\b/i, 'DROP'],
  [/\bRENAME\b/i, 'RENAME'],
  [/\bDELETE\s+FROM\b/i, 'DELETE FROM'],
];

/** Removes comments so that an explanation in a comment is never flagged. */
function statementsOnly(sql: string): string {
  return sql.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
}

function destructiveStatements(sql: string): string[] {
  const code = statementsOnly(sql);
  return DESTRUCTIVE.filter(([pattern]) => pattern.test(code)).map(([, name]) => name);
}

test('the check recognises destructive statements and ignores comments', () => {
  assert.deepEqual(destructiveStatements('ALTER TABLE t DROP COLUMN c;'), ['DROP']);
  assert.deepEqual(destructiveStatements('ALTER TABLE t RENAME TO u;'), ['RENAME']);
  assert.deepEqual(destructiveStatements('DELETE FROM t;'), ['DELETE FROM']);
  // Filling a new column in an expand step is safe: older code ignores it.
  assert.deepEqual(destructiveStatements('UPDATE t SET c = 1;'), []);
  assert.deepEqual(
    destructiveStatements('-- we never DROP TABLE here\nCREATE TABLE t (c TEXT);'),
    [],
  );
  assert.deepEqual(destructiveStatements('ALTER TABLE t ADD COLUMN c TEXT;'), []);
});

const files = readdirSync('migrations').filter((name) => name.endsWith('.sql'));

test('migrations are numbered without gaps or duplicates', () => {
  const numbers = files.map((name) => Number(/^(\d{4})_/.exec(name)?.[1])).sort((a, b) => a - b);
  assert.ok(numbers.length > 0, 'No migrations found');
  numbers.forEach((value, index) => {
    assert.equal(value, index + 1, `Unexpected migration number ${String(value)}`);
  });
});

for (const file of files) {
  test(`${file} only adds, or is a declared contract step`, () => {
    const sql = readFileSync(`migrations/${file}`, 'utf8');
    const found = destructiveStatements(sql);
    if (found.length === 0) return;
    assert.match(
      sql,
      /^--\s*contract:\s*\S+/m,
      `${file} uses ${found.join(', ')}. Migrations only add (docs/operations.md). ` +
        'A removal needs a "-- contract:" comment naming the release that stopped using it.',
    );
  });
}
