import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { DAILY_HITS, deleteOldBudgets, takeFromBudget } from './budget.ts';
import type { D1Database } from './d1.ts';

/** D1 on top of Node's built-in SQLite, the engine D1 runs on, for the real upsert. */
function sqliteD1(): D1Database & { sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(
    readFileSync(new URL('../migrations/0005_create_write_budget.sql', import.meta.url), 'utf8'),
  );
  return {
    sqlite,
    prepare(query: string) {
      let values: (string | number)[] = [];
      const statement = {
        bind(...bound: unknown[]) {
          values = bound as (string | number)[];
          return statement;
        },
        run() {
          const { changes } = sqlite.prepare(query).run(...values);
          return Promise.resolve({ meta: { changes: Number(changes) } });
        },
      };
      return statement;
    },
  };
}

const now = new Date('2027-03-10T12:00:00Z');

test('the budget allows the daily number of hits, then nothing', async () => {
  const db = sqliteD1();
  db.sqlite
    .prepare('INSERT INTO write_budget (day, scope, writes) VALUES (?, ?, ?)')
    .run('2027-03-10', 'site_events', DAILY_HITS.site_events - 2);

  const results = [];
  for (let hit = 0; hit < 4; hit++) results.push(await takeFromBudget(db, 'site_events', now));
  assert.deepEqual(results, [true, true, false, false]);
});

test('each counter and each day has its own budget', async () => {
  const db = sqliteD1();
  db.sqlite
    .prepare('INSERT INTO write_budget (day, scope, writes) VALUES (?, ?, ?)')
    .run('2027-03-10', 'site_events', DAILY_HITS.site_events);

  assert.equal(await takeFromBudget(db, 'site_events', now), false);
  assert.equal(await takeFromBudget(db, 'agent_visits', now), true);
  assert.equal(await takeFromBudget(db, 'site_events', new Date('2027-03-11T00:00:00Z')), true);
});

test('the budgets of past days are deleted by the cron job', async () => {
  const db = sqliteD1();
  await takeFromBudget(db, 'agent_visits', new Date('2027-01-01T00:00:00Z'));
  await takeFromBudget(db, 'agent_visits', now);
  await deleteOldBudgets(db, now);
  const days = db.sqlite.prepare('SELECT day FROM write_budget').all();
  assert.deepEqual(
    days.map((row) => row.day),
    ['2027-03-10'],
  );
});
