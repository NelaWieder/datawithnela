import assert from 'node:assert/strict';
import { test } from 'node:test';
import { updateAlert, type CheckResult } from '../scripts/live-alert.ts';
import { bestOf, slowdowns } from '../scripts/live-speed.ts';

/**
 * The scheduled checks run only against the live site, so their own logic is
 * checked here: when a page counts as slow, and when an alert is sent.
 */

test('a page within the limits is not reported, even after one slow run', () => {
  const best = bestOf([
    { score: 71, lcp: 4100 },
    { score: 98, lcp: 1100 },
  ]);
  assert.deepEqual(slowdowns('/pl/', best), []);
});

test('a page that is slow in every run is reported', () => {
  const best = bestOf([
    { score: 71, lcp: 4100 },
    { score: 82, lcp: 3200 },
  ]);
  assert.deepEqual(slowdowns('/pl/', best), [
    '/pl/: performance 82, expected at least 90',
    '/pl/: LCP 3200 ms, expected at most 2500 ms',
  ]);
});

const TITLE = 'Live site: availability check is failing';

const result: CheckResult = {
  check: 'availability',
  passed: false,
  report: '/pl/: status 500, expected 200',
  runUrl: 'https://github.test/run/1',
  repository: 'owner/site',
  owner: 'owner',
  token: 'token',
};

/** Runs the alert against a fake GitHub and returns every change it asked for. */
async function changes(input: CheckResult, openIssues: object[]) {
  const calls: { method: string; path: string; body: Record<string, unknown> }[] = [];
  await updateAlert(input, (url, init) => {
    const method = init?.method ?? 'GET';
    if (method === 'GET') return Promise.resolve(Response.json(openIssues));
    calls.push({
      method,
      path: new URL(url).pathname,
      body: JSON.parse(init?.body as string) as Record<string, unknown>,
    });
    return Promise.resolve(Response.json({ number: 7 }));
  });
  return calls;
}

test('the first failure opens one issue, assigned to the owner, with the output', async () => {
  const [call, ...others] = await changes(result, [{ number: 3, title: 'Something else' }]);
  assert.equal(others.length, 0);
  assert.equal(call?.path, '/repos/owner/site/issues');
  assert.equal(call.body.title, TITLE);
  assert.deepEqual(call.body.assignees, ['owner']);
  assert.match(call.body.body as string, /status 500/);
});

test('while the issue is open, further failures stay silent', async () => {
  assert.deepEqual(await changes(result, [{ number: 7, title: TITLE }]), []);
});

test('the issue is closed once the check passes again', async () => {
  const calls = await changes({ ...result, passed: true }, [{ number: 7, title: TITLE }]);
  assert.deepEqual(
    calls.map(({ method, path }) => `${method} ${path}`),
    ['POST /repos/owner/site/issues/7/comments', 'PATCH /repos/owner/site/issues/7'],
  );
  assert.equal(calls[1]?.body.state, 'closed');
});

test('a passing check changes nothing, and leaves the alert of the other check open', async () => {
  const other = { number: 8, title: 'Live site: speed check is failing' };
  assert.deepEqual(await changes({ ...result, passed: true }, [other]), []);
});

test('a refused request is an error, so a silent monitor shows as a red run', async () => {
  await assert.rejects(
    updateAlert(result, () => Promise.resolve(new Response('no access', { status: 403 }))),
    /GitHub answered 403/,
  );
});
