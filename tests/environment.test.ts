import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isPreviewHost } from '../src/lib/environment.ts';

/**
 * Pull request previews (ADR-0011) must never load GTM or Mouseflow, so their
 * data never reaches the production GA4 property or Mouseflow project.
 */

test('pull request previews on workers.dev are recognised', () => {
  assert.equal(isPreviewHost('pr-34-datawithnela.nela.workers.dev'), true);
  assert.equal(isPreviewHost('workers.dev'), true);
});

test('the production site and local development are not previews', () => {
  assert.equal(isPreviewHost('datawithnela.com'), false);
  assert.equal(isPreviewHost('localhost'), false);
  assert.equal(isPreviewHost('127.0.0.1'), false);
  assert.equal(isPreviewHost('workers.dev.example.com'), false);
  assert.equal(isPreviewHost('notworkers.dev'), false);
});
