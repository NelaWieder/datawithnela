import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  agentFamilies,
  classifyUserAgent,
  deleteExpiredAgentVisits,
  loggedPath,
  OTHER_PATH,
  recordAgentVisit,
} from './agents.ts';
import type { D1Database, D1PreparedStatement } from './d1.ts';
import worker from './index.ts';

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

const userAgents = {
  chrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  gptBot:
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot',
  claudeUser: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0)',
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  vertex: 'Google-CloudVertexBot',
};

test('known bots are recognised by their product token', () => {
  assert.equal(classifyUserAgent(userAgents.gptBot)?.token, 'GPTBot');
  assert.equal(classifyUserAgent(userAgents.claudeUser)?.token, 'Claude-User');
  assert.equal(classifyUserAgent(userAgents.googlebot)?.token, 'Googlebot');
  assert.equal(classifyUserAgent(userAgents.vertex)?.token, 'Google-CloudVertexBot');
  assert.equal(classifyUserAgent('mozilla/5.0 (compatible; gptbot/1.2)')?.token, 'GPTBot');
});

test('browsers and empty user agents are not bots', () => {
  assert.equal(classifyUserAgent(userAgents.chrome), undefined);
  assert.equal(classifyUserAgent(''), undefined);
  assert.equal(classifyUserAgent(null), undefined);
});

test('a token is matched as a whole word, not inside a longer name', () => {
  assert.equal(classifyUserAgent('NotGPTBotReally/1.0'), undefined);
  for (const outer of agentFamilies) {
    for (const inner of agentFamilies) {
      if (outer === inner) continue;
      assert.notEqual(
        classifyUserAgent(`compatible; ${outer.token}/1.0`)?.token,
        inner.token,
        `${outer.token} is classified as ${inner.token}`,
      );
    }
  }
});

test('the stored path has no query string and collapses everything that is not a page', () => {
  const url = new URL('https://datawithnela.com/pl/lab/?utm_source=x&email=a@b.c#adr');
  assert.equal(loggedPath(url, 200), '/pl/lab/');
  assert.equal(loggedPath(new URL('https://datawithnela.com/pl'), 307), '/pl');
  assert.equal(loggedPath(new URL('https://datawithnela.com/wp-login.php'), 404), OTHER_PATH);
  assert.equal(loggedPath(new URL(`https://datawithnela.com/${'a'.repeat(200)}`), 200), OTHER_PATH);
});

test('a visit increments the counter for its day, bot and path', async () => {
  const db = fakeDb();
  const family = classifyUserAgent(userAgents.gptBot);
  assert.ok(family);
  await recordAgentVisit(db, family, '/en/', new Date('2026-12-18T23:59:59.999Z'));
  assert.equal(db.calls.length, 1);
  assert.match(
    db.calls[0]?.query ?? '',
    /ON CONFLICT \(day, agent, path\) DO UPDATE SET hits = hits \+ 1/,
  );
  assert.deepEqual(db.calls[0]?.values, ['2026-12-18', 'GPTBot', '/en/']);
});

test('a flood of bot requests stops at the daily write budget', async () => {
  const family = agentFamilies[0];
  assert.ok(family);
  const db = fakeDb({ budgetLeft: 2 });
  for (let request = 0; request < 5; request++) await recordAgentVisit(db, family, '/en/');
  assert.equal(db.calls.length, 2);
});

test('retention deletes days older than 25 months', async () => {
  const db = fakeDb();
  await deleteExpiredAgentVisits(db, new Date('2026-12-18T03:17:00.000Z'));
  assert.deepEqual(db.calls[0]?.values, ['2024-11-18']);
});

// The Worker end to end, with static assets and D1 replaced by fakes.

function setup(options: { assetStatus?: number; dbFails?: boolean } = {}) {
  const db = fakeDb({ fail: options.dbFails ?? false });
  const pending: Promise<unknown>[] = [];
  const env = {
    DB: db,
    ALLOWED_ORIGINS: 'https://datawithnela.com',
    ASSETS: {
      fetch: () => Promise.resolve(new Response('page', { status: options.assetStatus ?? 200 })),
    },
  };
  const context = { waitUntil: (promise: Promise<unknown>) => pending.push(promise) };
  const get = async (path: string, userAgent: string) => {
    const response = await worker.fetch(
      new Request(`https://datawithnela.com${path}`, { headers: { 'User-Agent': userAgent } }),
      env,
      context,
    );
    await Promise.all(pending);
    return response;
  };
  return { db, get };
}

test('a person’s request is served and nothing is written', async () => {
  const { db, get } = setup();
  const response = await get('/pl/?ref=linkedin', userAgents.chrome);
  assert.equal(response.status, 200);
  assert.equal(db.calls.length, 0);
});

test('a bot’s request is served and counted without its query string', async () => {
  const { db, get } = setup();
  const response = await get('/pl/?ref=linkedin', userAgents.gptBot);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'page');
  assert.deepEqual(db.calls[0]?.values.slice(1), ['GPTBot', '/pl/']);
});

test('a bot probing missing pages is counted under one path', async () => {
  const { db, get } = setup({ assetStatus: 404 });
  await get('/.env', userAgents.gptBot);
  assert.deepEqual(db.calls[0]?.values.slice(1), ['GPTBot', OTHER_PATH]);
});

test('a failed write never breaks the page', async () => {
  const { get } = setup({ dbFails: true });
  const response = await get('/en/', userAgents.claudeUser);
  assert.equal(response.status, 200);
});

test('API calls are not counted as page visits', async () => {
  const { db, get } = setup();
  await get('/api/unknown', userAgents.gptBot);
  assert.equal(db.calls.length, 0);
});
