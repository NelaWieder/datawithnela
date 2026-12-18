import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

/**
 * The Gmail retention script runs in Google Apps Script, outside this site,
 * but it deletes mail, so its safety rules are tested here against a fake
 * mailbox: only messages exchanged through the contact address are ever
 * deleted, and nothing is deleted before deletion is enabled.
 */

const source = readFileSync(
  new URL('../ops/gmail-retention/retention.gs', import.meta.url),
  'utf8',
);

interface FakeMessage {
  from: string;
  to: string;
  cc?: string;
  date: Date;
  trashed: boolean;
}

function message(from: string, to: string, yearsAgo: number, cc = ''): FakeMessage {
  const date = new Date();
  date.setFullYear(date.getFullYear() - yearsAgo);
  return { from, to, cc, date, trashed: false };
}

function thread(subject: string, messages: FakeMessage[]) {
  const sorted = messages.toSorted((a, b) => a.date.getTime() - b.date.getTime());
  return {
    getMessages: () =>
      messages.map((m) => ({
        getFrom: () => m.from,
        getTo: () => m.to,
        getCc: () => m.cc ?? '',
        getDate: () => m.date,
        moveToTrash: () => {
          m.trashed = true;
        },
      })),
    getMessageCount: () => messages.length,
    getFirstMessageSubject: () => subject,
    getLastMessageDate: () => sorted.at(-1)?.date ?? new Date(),
  };
}

/** Loads the script with a fake GmailApp that returns the given threads. */
function load(threads: ReturnType<typeof thread>[], { enabled }: { enabled: boolean }) {
  const logs: string[] = [];
  const context = {
    console: { log: (line: string) => logs.push(line) },
    GmailApp: {
      search: (_query: string, start: number, max: number) => threads.slice(start, start + max),
    },
  };
  vm.createContext(context);
  const code = enabled
    ? source.replace('const DELETION_ENABLED = false;', 'const DELETION_ENABLED = true;')
    : source;
  vm.runInContext(
    `${code}\nthis.run = { previewCorrespondence, deleteExpiredCorrespondence, isContactMessage };`,
    context,
  );
  return {
    logs,
    run: (context as unknown as { run: Record<string, (...args: unknown[]) => unknown> }).run,
  };
}

const contact = 'contact@datawithnela.com';
const privateAddress = 'nela.wieder@gmail.com';

function mailbox() {
  const oldRecruiter = message('Recruiter <hr@example.com>', contact, 4);
  const oldReply = message(`Nela Wieder <${contact}>`, 'hr@example.com', 4);
  const privateForward = message(privateAddress, 'friend@example.com', 4);
  const recent = message('Someone <someone@example.com>', contact, 1);
  const spoof = message(`"${contact}" <spoof@example.com>`, privateAddress, 5);
  return {
    messages: { oldRecruiter, oldReply, privateForward, recent, spoof },
    threads: [
      thread('Old job offer', [oldRecruiter, oldReply, privateForward]),
      thread('Recent question', [recent]),
      thread('Lookalike sender', [spoof]),
    ],
  };
}

test('only exact contact addresses count, never display names or lookalikes', () => {
  const { run } = load([], { enabled: false });
  const isContact = (from: string, to: string, cc = '') =>
    run.isContactMessage?.({ getFrom: () => from, getTo: () => to, getCc: () => cc });

  assert.equal(isContact('a@example.com', contact), true);
  assert.equal(isContact('a@example.com', '"Nela" <Contact@DataWithNela.com>'), true);
  assert.equal(isContact('a@example.com', privateAddress, contact), true);
  assert.equal(isContact('a@example.com', privateAddress), false);
  assert.equal(isContact(`"${contact}" <spoof@example.com>`, privateAddress), false);
  assert.equal(isContact('a@example.com', `x${contact}`), false);
  assert.equal(isContact('a@example.com', `${contact}.example.com`), false);
});

test('the preview deletes nothing and lists only contact conversations', () => {
  const { messages, threads } = mailbox();
  const { run, logs } = load(threads, { enabled: true });
  run.previewCorrespondence?.();

  assert.ok(Object.values(messages).every((m) => !m.trashed));
  assert.equal(logs.filter((line) => line.startsWith('WOULD DELETE')).length, 1);
  assert.ok(logs.some((line) => line.startsWith('keep') && line.includes('Recent question')));
  assert.ok(!logs.some((line) => line.includes('Lookalike sender')));
});

test('deletion refuses to run until it is enabled', () => {
  const { messages, threads } = mailbox();
  const { run } = load(threads, { enabled: false });

  assert.throws(() => run.deleteExpiredCorrespondence?.(), /disabled/);
  assert.ok(Object.values(messages).every((m) => !m.trashed));
});

test('deletion removes expired contact messages and keeps everything else', () => {
  const { messages, threads } = mailbox();
  const { run } = load(threads, { enabled: true });
  run.deleteExpiredCorrespondence?.();

  assert.equal(messages.oldRecruiter.trashed, true);
  assert.equal(messages.oldReply.trashed, true);
  assert.equal(messages.privateForward.trashed, false, 'a private message in the same thread');
  assert.equal(messages.recent.trashed, false, 'a conversation younger than three years');
  assert.equal(messages.spoof.trashed, false, 'a lookalike display name');
});
