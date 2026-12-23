import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { archive, plan } from '../src/data/ab-test-plan.ts';
import {
  daysInclusive,
  detectableLift,
  falseWinRisk,
  largestFairShare,
  sampleSizePerGroup,
  smallestExcludedDrop,
} from '../src/lib/ab-test.ts';

/**
 * The A/B test plan on the Lab page is written by hand in two languages. These
 * checks recalculate its figures, so the text always matches the inputs in
 * src/data/ab-test-plan.ts.
 */

const baseline = archive.clicks / archive.assignments;
const perDay = archive.assignments / daysInclusive(archive.firstDay, archive.lastDay);
const perArm = archive.assignments / archive.arms;
const perGroup = sampleSizePerGroup(baseline, plan.minimumLift);

test('the sample size formula matches a calculation by hand', () => {
  // By hand: 2.8016² × (0.5 × 0.5 + 0.6 × 0.4) / 0.1² = 384.6, rounded up.
  assert.equal(sampleSizePerGroup(0.5, 0.2), 385);
  assert.throws(() => sampleSizePerGroup(0.5, 0), RangeError);
  assert.throws(() => sampleSizePerGroup(0.5, 1.5), RangeError);
});

test('the detectable lift is the inverse of the sample size', () => {
  assert.ok(Math.abs(detectableLift(baseline, perGroup) - plan.minimumLift) < 1e-6);
});

test('the people who open the article are enough for the guardrail metric', () => {
  assert.ok(smallestExcludedDrop(perGroup * baseline) < plan.guardrailMargin);
});

for (const lang of ['pl', 'en'] as const) {
  const path = `docs/lab/${lang}/ab-test-plan.md`;
  // Polish groups digits with (non-breaking) spaces; compare with plain ones.
  const text = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\s/g, ' ');
  const count = (value: number) => {
    const grouped = Math.round(value).toLocaleString('en');
    return lang === 'pl' ? grouped.replaceAll(',', ' ') : grouped;
  };
  const percent = (value: number, digits: number) => {
    const fixed = (value * 100).toFixed(digits);
    return `${lang === 'pl' ? fixed.replace('.', ',') : fixed}%`;
  };

  test(`${path} quotes the archive and the results correctly`, () => {
    const quoted = [
      count(archive.experiments),
      count(archive.assignments),
      count(archive.clicks),
      count(archive.suspectExperiments),
      `(${percent(archive.suspectExperiments / archive.experiments, 0)})`,
      percent(baseline, 2),
      percent(baseline * (1 + plan.minimumLift), 2),
      count(perDay),
      count(perArm),
      percent(detectableLift(baseline, perArm), 0),
      percent(falseWinRisk(4), 0),
      percent(falseWinRisk(10), 0),
      percent(largestFairShare(2 * perGroup), 2),
      // Rounded to hundreds in the text: people who open the article in each group.
      count(Math.round((perGroup * baseline) / 100) * 100),
    ];
    for (const figure of quoted) assert.ok(text.includes(figure), `${path} lacks ${figure}`);
  });

  test(`${path} has a correct row for every compared lift`, () => {
    for (const lift of plan.comparedLifts) {
      const size = sampleSizePerGroup(baseline, lift);
      const cells = [
        count(size),
        count(2 * size),
        percent((2 * size) / plan.days / perDay, 1),
      ].join(' | ');
      assert.ok(text.replace(/ +/g, ' ').includes(cells), `${path} lacks the row ${cells}`);
    }
  });
}
