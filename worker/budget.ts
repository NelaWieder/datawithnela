/**
 * Daily write budget of the counters (ADR-0009). On the free plan D1 accepts
 * 100,000 writes a day for the whole database and then rejects every write
 * until midnight UTC, consent records included (ADR-0003). A flood of fake bot
 * requests or scripted events must not get that far, so each counter takes at
 * most its daily share.
 *
 * The budget is one row per day and counter: checking it reads one row, which
 * stays cheap however many rows the counters hold. A counted hit costs two
 * writes (budget and counter); once the budget is spent, nothing is written.
 */
import { monthsAgo } from './consent.ts';
import type { D1Database } from './d1.ts';

export type BudgetScope = 'agent_visits' | 'site_events';

/** Counted hits a day per counter: 2 × 10,000 writes each, 40% of D1's daily writes in total. */
export const DAILY_HITS: Record<BudgetScope, number> = {
  agent_visits: 10_000,
  site_events: 10_000,
};

/** D1 reports how many rows a statement changed in `meta.changes`. */
function changes(result: unknown): number {
  if (typeof result !== 'object' || result === null || !('meta' in result)) return 0;
  const { meta } = result;
  if (typeof meta !== 'object' || meta === null || !('changes' in meta)) return 0;
  return Number(meta.changes) || 0;
}

/**
 * Takes one hit from today's budget. Returns false when it is spent: the
 * conditional upsert then changes no row and writes nothing.
 */
export async function takeFromBudget(
  db: D1Database,
  scope: BudgetScope,
  now: Date = new Date(),
): Promise<boolean> {
  const result = await db
    .prepare(
      `INSERT INTO write_budget (day, scope, writes) VALUES (?, ?, 1)
       ON CONFLICT (day, scope) DO UPDATE SET writes = writes + 1 WHERE writes < ?`,
    )
    .bind(now.toISOString().slice(0, 10), scope, DAILY_HITS[scope])
    .run();
  return changes(result) > 0;
}

/** Daily cron job: the budget only matters for the current day. */
export async function deleteOldBudgets(db: D1Database, now: Date = new Date()): Promise<void> {
  const cutoff = monthsAgo(now, 1).toISOString().slice(0, 10);
  await db.prepare('DELETE FROM write_budget WHERE day < ?').bind(cutoff).run();
}
