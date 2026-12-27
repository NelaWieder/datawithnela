/**
 * Inputs of the A/B test plan on the Lab page (docs/lab/{pl,en}/ab-test-plan.md).
 * tests/ab-test-plan.test.ts recalculates every result quoted in the text from
 * this file, so the text cannot drift from the numbers.
 */

/**
 * Totals published in the data descriptor of the Upworthy Research Archive:
 * Matias, Munger, Aubin Le Quere, Ebersole (2021), https://doi.org/10.1038/s41597-021-00934-7,
 * with the 2024 correction https://doi.org/10.1038/s41597-024-03600-w.
 * Article and dataset: CC BY 4.0.
 */
export const archive = {
  experiments: 32_487,
  arms: 150_817,
  /** Browser sessions assigned to an arm; within a test each one is counted once. */
  assignments: 538_272_878,
  clicks: 8_182_674,
  firstDay: '2013-01-24',
  lastDay: '2015-04-30',
  /** Tests from 25 June 2013 to 10 January 2014, probably not randomised correctly. */
  suspectExperiments: 7_004,
} as const;

/** Choices made for this plan. They are judgements, not facts from the archive. */
export const plan = {
  /** The smallest relative lift in the click rate the test should not miss. */
  minimumLift: 0.05,
  /** The drop in completed reads (as a share of openers) the test must be able to rule out. */
  guardrailMargin: 0.03,
  /** Two full weeks, so every weekday counts twice. */
  days: 14,
  /** Other lifts shown in the table, to make the cost of precision visible. */
  comparedLifts: [0.023, 0.05, 0.1, 0.2],
} as const;
