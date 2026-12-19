import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deleteExpiredConsents, handleConsent, monthsAgo, type ConsentEnv } from './consent.ts';
import type { D1Database, D1PreparedStatement } from './d1.ts';

const now = new Date('2026-12-18T20:00:00.000Z');
const origin = 'https://datawithnela.com';

const validRecord = {
  consent_id: '3f0c8e9a-6b1d-4c2e-9a7f-1b2c3d4e5f60',
  decided_at: '2026-12-18T19:59:58.123Z',
  policy_version: '2.0',
  banner_hash: '0123456789abcdef',
  site_version: 'fc972d8c0358602ad2807f5484c6b46a2fb068b1',
  method: 'accept_all',
  preferences: 'granted',
  statistics: 'granted',
  recordings: 'denied',
  lang: 'pl',
  action: 'first_choice',
};

interface Call {
  query: string;
  values: unknown[];
}

/** In-memory stand-in for D1 that records every statement. */
function fakeDb(options: { fail?: boolean } = {}): D1Database & { calls: Call[] } {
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
          calls.push(call);
          return Promise.resolve({ success: true });
        },
      };
      return statement;
    },
  };
}

function env(db = fakeDb()): ConsentEnv & { DB: ReturnType<typeof fakeDb> } {
  return { DB: db, ALLOWED_ORIGINS: `${origin}, http://localhost:8787` };
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${origin}/api/consent`, {
    method: 'POST',
    headers: {
      Origin: origin,
      'Content-Type': 'application/json',
      // Present on every real request; the endpoint must not store either of them.
      'User-Agent': 'Mozilla/5.0 (test)',
      'CF-Connecting-IP': '203.0.113.7',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('a valid record is stored once and answered with 204', async () => {
  const testEnv = env();
  const response = await handleConsent(post(validRecord), testEnv, now);

  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(testEnv.DB.calls.length, 1);
  const [call] = testEnv.DB.calls;
  assert.match(call?.query ?? '', /^INSERT OR IGNORE INTO consent_log/);
  assert.deepEqual(call?.values, [...Object.values(validRecord), now.toISOString()]);
});

test('the stored values never include the IP address or user agent', async () => {
  const testEnv = env();
  await handleConsent(post(validRecord), testEnv, now);
  const stored = JSON.stringify(testEnv.DB.calls);
  assert.doesNotMatch(stored, /203\.0\.113\.7/);
  assert.doesNotMatch(stored, /Mozilla/);
});

test('unknown fields are rejected, so nothing extra can be stored', async () => {
  const testEnv = env();
  const response = await handleConsent(
    post({ ...validRecord, user_agent: 'Mozilla/5.0' }),
    testEnv,
    now,
  );
  assert.equal(response.status, 400);
  assert.equal(testEnv.DB.calls.length, 0);
});

test('invalid values are rejected', async () => {
  const invalid: Record<string, unknown>[] = [
    { consent_id: 'not-a-uuid' },
    { decided_at: '2026-12-18 19:59' },
    { decided_at: '2026-12-18T19:59:58+01:00' },
    { policy_version: 'latest' },
    { banner_hash: 'XYZ' },
    { site_version: 'main' },
    { method: 'click' },
    { received_at: '2026-12-18T19:59:58.123Z' },
    { statistics: 'yes' },
    { recordings: true },
    { lang: 'de' },
    { action: 'accept' },
  ];
  for (const change of invalid) {
    const testEnv = env();
    const response = await handleConsent(post({ ...validRecord, ...change }), testEnv, now);
    assert.equal(response.status, 400, JSON.stringify(change));
    assert.equal(testEnv.DB.calls.length, 0);
  }
});

test('missing fields are rejected', async () => {
  const withoutLang: Partial<typeof validRecord> = { ...validRecord };
  delete withoutLang.lang;
  const response = await handleConsent(post(withoutLang), env(), now);
  assert.equal(response.status, 400);
});

test('decisions from the future or past the retention period are rejected', async () => {
  const future = await handleConsent(
    post({ ...validRecord, decided_at: '2026-12-18T20:10:00.000Z' }),
    env(),
    now,
  );
  assert.equal(future.status, 400);

  const tooOld = await handleConsent(
    post({ ...validRecord, decided_at: '2023-11-01T00:00:00.000Z' }),
    env(),
    now,
  );
  assert.equal(tooOld.status, 400);

  // A pending record retried a few days later is still accepted.
  const retried = await handleConsent(
    post({ ...validRecord, decided_at: '2026-12-10T08:00:00.000Z' }),
    env(),
    now,
  );
  assert.equal(retried.status, 204);
});

test('requests from other origins, or without one, are refused', async () => {
  const foreign = await handleConsent(post(validRecord, { Origin: 'https://evil.example' }), env());
  assert.equal(foreign.status, 403);

  const request = new Request(`${origin}/api/consent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(validRecord),
  });
  assert.equal((await handleConsent(request, env())).status, 403);
});

test('only JSON POST requests of a small size are accepted', async () => {
  const get = new Request(`${origin}/api/consent`, { headers: { Origin: origin } });
  const getResponse = await handleConsent(get, env());
  assert.equal(getResponse.status, 405);
  assert.equal(getResponse.headers.get('Allow'), 'POST');

  const form = await handleConsent(
    post(validRecord, { 'Content-Type': 'application/x-www-form-urlencoded' }),
    env(),
    now,
  );
  assert.equal(form.status, 415);

  const large = await handleConsent(post({ ...validRecord, pad: 'x'.repeat(2000) }), env(), now);
  assert.equal(large.status, 413);

  const broken = await handleConsent(post('{"consent_id":'), env(), now);
  assert.equal(broken.status, 400);
});

test('a database failure returns 503 so the browser retries later', async () => {
  const response = await handleConsent(post(validRecord), env(fakeDb({ fail: true })), now);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Retry-After'), '3600');
});

test('the retention job deletes records older than 3 years', async () => {
  const db = fakeDb();
  await deleteExpiredConsents(db, now);
  assert.deepEqual(db.calls, [
    {
      query: 'DELETE FROM consent_log WHERE decided_at < ?',
      values: ['2023-12-18T20:00:00.000Z'],
    },
  ]);
});

test('monthsAgo counts calendar months in UTC', () => {
  assert.equal(
    monthsAgo(new Date('2026-03-31T12:00:00.000Z'), 1).toISOString(),
    // JavaScript rolls 31 February over to 3 March; one extra day of retention is harmless.
    '2026-03-03T12:00:00.000Z',
  );
});

test('the server records its own receipt time, which the browser cannot set', async () => {
  const testEnv = env();
  await handleConsent(post(validRecord), testEnv, now);
  const values = testEnv.DB.calls[0]?.values ?? [];
  assert.equal(values.at(-1), '2026-12-18T20:00:00.000Z');
  assert.match(testEnv.DB.calls[0]?.query ?? '', /received_at\)/);
});
