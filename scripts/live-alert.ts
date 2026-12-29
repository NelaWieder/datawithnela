/**
 * Turns the result of a live check into a GitHub issue: opened and assigned to
 * the owner when the check starts failing, closed when it passes again. GitHub
 * e-mails the owner about both, so one outage means two messages, however many
 * times the check runs in between.
 *
 * Run by .github/workflows/live-check.yml, which sets every variable:
 * CHECK (name), OUTCOME (success or failure), REPORT (file with the output),
 * RUN_URL, GITHUB_REPOSITORY, OWNER and GH_TOKEN.
 */
import { readFileSync } from 'node:fs';

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface CheckResult {
  check: string;
  passed: boolean;
  report: string;
  runUrl: string;
  repository: string;
  owner: string;
  token: string;
}

interface Issue {
  number: number;
  title: string;
  pull_request?: unknown;
}

const BOT = 'github-actions[bot]';
/** GitHub refuses issue texts above 65,536 characters; the end of the output says what failed. */
const MAX_REPORT = 10_000;

/** Returns what was done, for the run's log. */
export async function updateAlert(result: CheckResult, fetchImpl: Fetch = fetch): Promise<string> {
  const { check, passed, report, runUrl, repository, owner, token } = result;
  const title = `Live site: ${check} check is failing`;

  async function api(method: string, path: string, body?: object): Promise<unknown> {
    const response = await fetchImpl(`https://api.github.com/repos/${repository}/issues${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      throw new Error(`GitHub answered ${String(response.status)}: ${await response.text()}`);
    }
    return response.json();
  }

  // Only issues the workflow opened itself: anyone can open one with this title.
  const query = `?state=open&per_page=100&creator=${encodeURIComponent(BOT)}`;
  const issues = (await api('GET', query)) as Issue[];
  const open = issues.find((issue) => issue.title === title && !issue.pull_request);

  if (passed && open) {
    await api('POST', `/${String(open.number)}/comments`, {
      body: `The check passes again: ${runUrl}`,
    });
    await api('PATCH', `/${String(open.number)}`, { state: 'closed' });
    return `Closed issue #${String(open.number)}.`;
  }
  if (!passed && !open) {
    const created = (await api('POST', '', {
      title,
      assignees: [owner],
      body: [
        `The scheduled check of the live site failed: ${runUrl}`,
        '',
        '```text',
        report.trim().slice(-MAX_REPORT),
        '```',
        '',
        'What to do: "Monitoring the live site" in `docs/operations.md`.',
        'This issue closes itself when the check passes again.',
      ].join('\n'),
    })) as Issue;
    return `Opened issue #${String(created.number)}.`;
  }
  return open ? `Issue #${String(open.number)} is already open.` : 'No alert needed.';
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

if (import.meta.main) {
  console.log(
    await updateAlert({
      check: required('CHECK'),
      passed: required('OUTCOME') === 'success',
      report: readFileSync(required('REPORT'), 'utf8'),
      runUrl: required('RUN_URL'),
      repository: required('GITHUB_REPOSITORY'),
      owner: required('OWNER'),
      token: required('GH_TOKEN'),
    }),
  );
}
