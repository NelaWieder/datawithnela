/**
 * Prints the numbers behind the A/B test plan on the Lab page.
 * Run: `node scripts/ab-test-plan.ts`, or try another lift in percent:
 * `node scripts/ab-test-plan.ts 8`.
 */
import { archive, plan } from '../src/data/ab-test-plan.ts';
import { daysInclusive, detectableLift, sampleSizePerGroup } from '../src/lib/ab-test.ts';

const requested = process.argv[2];
const lifts = requested === undefined ? plan.comparedLifts : [Number(requested) / 100];
const baseline = archive.clicks / archive.assignments;
const perDay = archive.assignments / daysInclusive(archive.firstDay, archive.lastDay);
const perArm = archive.assignments / archive.arms;
const count = (value: number) => Math.round(value).toLocaleString('en');
const percent = (value: number) => `${(value * 100).toFixed(2)}%`;

console.log(`Baseline click rate: ${percent(baseline)}`);
console.log(`Assignments per day: ${count(perDay)}`);
console.log(`Average arm: ${count(perArm)}, detects ${percent(detectableLift(baseline, perArm))}`);
console.table(
  lifts.map((lift) => {
    const perGroup = sampleSizePerGroup(baseline, lift);
    return {
      lift: percent(lift),
      'per group': count(perGroup),
      both: count(2 * perGroup),
      [`traffic share for ${String(plan.days)} days`]: percent((2 * perGroup) / plan.days / perDay),
    };
  }),
);
