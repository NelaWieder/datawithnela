import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { D1Database, D1PreparedStatement } from './d1.ts';
import {
  countedDetail,
  countedPage,
  deleteExpiredSiteEvents,
  handleEvents,
  OTHER_PAGE,
} from './events.ts';

interface Call {
  query: string;
  values: unknown[];
}

/** A D1 stand-in; `budgetLeft` is how many hits the daily write budget still allows. */
function fakeDb(
  options: { fail?: boolean; budgetLeft?: number } = {},
): D1Database & { calls: Call[] } {
  let budgetLeft = options.budgetLeft ?? Infinity;
  const calls: Call[] = [];
  return {
    calls,
    prepare(query: string): D1PreparedStatement {
      const call: Call = { query, values: [] };
      const statement: D1PreparedStatement = {
        bind(...values: unknown[]) {
          call.values = values;
          return statement;
        },
        run() {
          if (options.fail) return Promise.reject(new Error('D1_ERROR: too many writes'));
          if (query.includes('write_budget') && query.startsWith('INSERT')) {
            const changes = budgetLeft > 0 ? 1 : 0;
            budgetLeft -= changes;
            return Promise.resolve({ meta: { changes } });
          }
          calls.push(call);
          return Promise.resolve({ meta: { changes: 1 } });
        },
      };
      return statement;
    },
  };
}

const origin = 'https://datawithnela.com';
const now = new Date('2027-03-10T12:00:00Z');

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${origin}/api/events`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

const pageView = {
  event: 'page_view',
  path: '/pl/lab/',
  parameters: { page_language: 'pl', theme_mode: 'dark' },
};

test('a page view adds one to its daily count', async () => {
  const db = fakeDb();
  const response = await handleEvents(post(pageView), { DB: db, ALLOWED_ORIGINS: origin }, now);
  assert.equal(response.status, 204);
  assert.equal(db.calls.length, 1);
  assert.deepEqual(db.calls[0]?.values, [
    '2027-03-10',
    'page_view',
    '/pl/lab/',
    'page_language=pl&theme_mode=dark',
  ]);
  assert.match(db.calls.at(0)?.query ?? '', /ON CONFLICT .* DO UPDATE SET hits = hits \+ 1/s);
});

test('requests from other origins, other methods or with other bodies write nothing', async () => {
  const db = fakeDb();
  const env = { DB: db, ALLOWED_ORIGINS: origin };
  const cases: [Request, number][] = [
    [post(pageView, { Origin: 'https://example.com' }), 403],
    [new Request(`${origin}/api/events`, { headers: { Origin: origin } }), 405],
    [post(pageView, { 'Content-Type': 'text/plain' }), 415],
    [post({ ...pageView, event: 'purchase' }), 400],
    // Speed measurements go to GA4 only (ADR-0013).
    [post({ ...pageView, event: 'web_vitals' }), 400],
    [post({ ...pageView, consent_id: 'x' }), 400],
    [post({ ...pageView, path: `/${'a'.repeat(600)}` }), 413],
  ];
  for (const [request, status] of cases) {
    assert.equal((await handleEvents(request, env, now)).status, status);
  }
  assert.equal(db.calls.length, 0);
});

test('unknown pages are counted together, without the address', () => {
  assert.equal(countedPage('/en/'), '/en/');
  assert.equal(countedPage('/en/privacy-policy/'), '/en/privacy-policy/');
  assert.equal(countedPage('/en/secret-token-123/'), OTHER_PAGE);
  assert.equal(countedPage('/pl/lab/?utm_source=x'), OTHER_PAGE);
});

test('only parameters with a fixed list of values are counted', () => {
  assert.equal(
    countedDetail('select_content', {
      content_type: 'gallery_image',
      content_id: 'free text typed by anyone',
      page_language: 'en',
    }),
    'content_type=gallery_image&page_language=en',
  );
  assert.equal(countedDetail('select_content', { content_type: 'not-in-the-plan' }), '');
  assert.equal(countedDetail('page_view', { theme_mode: 'light', extra: 'x' }), 'theme_mode=light');
});

test('once the daily write budget is spent, events are dropped silently', async () => {
  const db = fakeDb({ budgetLeft: 1 });
  const env = { DB: db, ALLOWED_ORIGINS: origin };
  assert.equal((await handleEvents(post(pageView), env, now)).status, 204);
  assert.equal((await handleEvents(post(pageView), env, now)).status, 204);
  assert.equal(db.calls.length, 1);
});

test('a D1 failure is invisible to the visitor', async () => {
  const response = await handleEvents(
    post(pageView),
    { DB: fakeDb({ fail: true }), ALLOWED_ORIGINS: origin },
    now,
  );
  assert.equal(response.status, 204);
});

test('the cron job deletes counts older than 25 months', async () => {
  const db = fakeDb();
  await deleteExpiredSiteEvents(db, now);
  assert.deepEqual(db.calls[0]?.values, ['2025-02-10']);
});
