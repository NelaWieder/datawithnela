/**
 * Sample size arithmetic for a two-sided comparison of two proportions with
 * equal groups, at a 5% significance level and 80% power (normal approximation).
 */

/** Standard normal quantiles for 97.5% (two-sided 5%) and 80%. */
const Z_SIGNIFICANCE = 1.959964;
const Z_POWER = 0.841621;
/** Two-sided 0.1%: the usual strict threshold for a sample ratio mismatch. */
const Z_SAMPLE_RATIO = 3.290527;

/** People needed in each group to detect a relative lift over the baseline rate. */
export function sampleSizePerGroup(baseline: number, relativeLift: number): number {
  const changed = baseline * (1 + relativeLift);
  if (!(baseline > 0 && baseline < 1 && changed > 0 && changed < 1 && relativeLift !== 0)) {
    throw new RangeError('Both rates must lie between 0 and 1 and must differ.');
  }
  const variance = baseline * (1 - baseline) + changed * (1 - changed);
  return Math.ceil(((Z_SIGNIFICANCE + Z_POWER) ** 2 * variance) / (changed - baseline) ** 2);
}

/** The smallest relative lift that a group of this size can detect (found by bisection). */
export function detectableLift(baseline: number, perGroup: number): number {
  let low = 0;
  let high = 1 / baseline - 1;
  for (let step = 0; step < 60; step += 1) {
    const middle = (low + high) / 2;
    if (sampleSizePerGroup(baseline, middle) > perGroup) low = middle;
    else high = middle;
  }
  return high;
}

/**
 * The smallest drop in a share, in absolute terms, that groups of this size can
 * rule out when nothing changed. Assumes a share of 50%, where the noise is largest.
 */
export function smallestExcludedDrop(perGroup: number): number {
  return (Z_SIGNIFICANCE + Z_POWER) * Math.sqrt((2 * 0.25) / perGroup);
}

/** The chance of at least one false win when several variants are compared with one control. */
export function falseWinRisk(comparisons: number, significance = 0.05): number {
  return 1 - (1 - significance) ** comparisons;
}

/** The largest share of all participants one group of a 50/50 split may reach by chance. */
export function largestFairShare(participants: number): number {
  return 0.5 + Z_SAMPLE_RATIO / (2 * Math.sqrt(participants));
}

/** Days from the first to the last date, both included. */
export function daysInclusive(first: string, last: string): number {
  return (Date.parse(last) - Date.parse(first)) / 86_400_000 + 1;
}
