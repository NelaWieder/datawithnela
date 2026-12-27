import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  consentCategories,
  policyHistory,
  type PolicyVersion,
} from '../src/data/consent-config.ts';
import { processingActivities } from '../src/data/processing.ts';
import { deviceStorage, vendors } from '../src/data/vendors.ts';
import { contentFingerprint, structureFingerprint } from '../src/lib/policy-fingerprint.ts';

/**
 * Rules the privacy policy data must follow, checked on every CI run. They
 * cover what TypeScript types cannot: relations between the data files and
 * the version history. Browser behaviour is checked in privacy.spec.ts.
 */

function duplicates(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

test('identifiers are unique', () => {
  assert.deepEqual(duplicates(vendors.map((vendor) => vendor.id)), []);
  assert.deepEqual(duplicates(processingActivities.map((activity) => activity.id)), []);
  assert.deepEqual(duplicates(deviceStorage.map((item) => `${item.type}:${item.key}`)), []);
});

test('every vendor receives data for at least one documented purpose', () => {
  const used = new Set(processingActivities.flatMap((activity) => activity.recipients));
  for (const item of deviceStorage) if (item.vendor !== 'self') used.add(item.vendor);
  for (const vendor of vendors) {
    assert.ok(
      used.has(vendor.id),
      `Vendor "${vendor.id}" is not a recipient in src/data/processing.ts. Remove it or document its purpose.`,
    );
  }
});

test('consent-based processing names the consent category that controls it', () => {
  for (const activity of processingActivities) {
    const needsConsent = activity.bases.some(({ basis }) => basis === 'consent');
    assert.equal(
      activity.consentCategory !== undefined,
      needsConsent,
      `"${activity.id}": set consentCategory exactly when the legal basis is consent.`,
    );
    assert.notEqual(
      activity.consentCategory,
      'necessary',
      `"${activity.id}": necessary needs no consent.`,
    );
  }
});

test('storage outside the necessary category is covered by a consent-based purpose', () => {
  const consented = new Set(processingActivities.map((activity) => activity.consentCategory));
  for (const item of deviceStorage) {
    if (item.category === 'necessary') continue;
    assert.ok(
      consented.has(item.category),
      `${item.type}:${item.key} is in "${item.category}", but no purpose in processing.ts asks for that consent.`,
    );
  }
});

test('the BigQuery copy is described wherever a visitor decides or reads about it', () => {
  const statistics = processingActivities.find(({ id }) => id === 'statistics');
  const banner = consentCategories.find(({ id }) => id === 'statistics');
  assert.ok(statistics && banner);
  assert.ok(statistics.recipients.includes('google-cloud'));
  assert.equal(statistics.consentCategory, 'statistics');
  for (const lang of ['pl', 'en'] as const) {
    assert.match(statistics.data[lang], /BigQuery/);
    assert.match(statistics.retention[lang], /BigQuery.*60 (dniach|days)/);
    assert.match(banner.description[lang], /BigQuery.*(UE|EU).*60 (dni|days)/);
  }
});

function major(entry: PolicyVersion): number {
  return Number(entry.version.split('.')[0]);
}

function compareVersions(a: PolicyVersion, b: PolicyVersion): number {
  const [aMajor = 0, aMinor = 0] = a.version.split('.').map(Number);
  const [bMajor = 0, bMinor = 0] = b.version.split('.').map(Number);
  return aMajor - bMajor || aMinor - bMinor;
}

test('the policy history is ordered from the newest version', () => {
  for (const entry of policyHistory) {
    assert.match(entry.version, /^\d+\.\d+$/, `Version "${entry.version}" must be MAJOR.MINOR.`);
    assert.match(entry.effective, /^\d{4}-\d{2}-\d{2}$/);
  }
  for (let i = 1; i < policyHistory.length; i++) {
    const newer = policyHistory[i - 1];
    const older = policyHistory[i];
    if (!newer || !older) continue;
    assert.ok(
      compareVersions(newer, older) > 0,
      `${newer.version} must be newer than ${older.version}.`,
    );
    assert.ok(newer.effective >= older.effective, `${newer.version} cannot take effect earlier.`);
    if (newer.fingerprint.structure !== older.fingerprint.structure) {
      assert.ok(
        major(newer) > major(older),
        `${newer.version} changes what is processed, so it needs a new major version.`,
      );
    }
  }
});

test('the current policy version matches the published content', () => {
  const [current] = policyHistory;
  const actual = { structure: structureFingerprint(), content: contentFingerprint() };
  if (
    actual.structure === current.fingerprint.structure &&
    actual.content === current.fingerprint.content
  ) {
    return;
  }
  const level = actual.structure === current.fingerprint.structure ? 'minor' : 'major';
  assert.fail(
    `The privacy policy changed, but version ${current.version} still describes the old content.\n` +
      `Add a new ${level} version on top of policyHistory in src/data/consent-config.ts, ` +
      `with the date, a plain-language summary of the change and this fingerprint:\n` +
      `fingerprint: { structure: '${actual.structure}', content: '${actual.content}' }`,
  );
});
