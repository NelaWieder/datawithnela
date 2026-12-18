import type { Lang } from '../i18n/ui';

type Localized = Record<Lang, string>;

/**
 * One published version of the privacy policy.
 *
 * Versions are MAJOR.MINOR. A major version changes what is processed: a new
 * purpose, recipient, device storage key, consent category, legal basis or
 * browser domain. A minor version changes only wording. From Release 2 a new
 * major version also asks every visitor for consent again (CLAUDE.md, section 6).
 *
 * The fingerprints tie a version to the exact policy content. tests/policy.test.ts
 * recomputes them and fails when the content changed without a new entry here,
 * or when a structural change came with only a minor version.
 * `npm run policy:fingerprint` prints the values for a new entry.
 */
export interface PolicyVersion {
  version: `${number}.${number}`;
  /** Date this version took effect (YYYY-MM-DD). */
  effective: string;
  /** What changed, in plain language, shown in the policy's change history. */
  changes: Localized;
  fingerprint: {
    /** What is processed, by whom and on which basis. */
    structure: string;
    /** Every published word, structure included. */
    content: string;
  };
}

/** Newest first. Never edit a published entry: add a new one on top. */
export const policyHistory: readonly [PolicyVersion, ...PolicyVersion[]] = [
  {
    version: '1.0',
    effective: '2026-12-18',
    changes: {
      pl: 'Pierwsza wersja polityki.',
      en: 'First version of the policy.',
    },
    fingerprint: {
      structure: '75e5d335a91c7d20',
      content: '69f871fe4b848195',
    },
  },
];

/** The version in force. */
export const policy = policyHistory[0];
