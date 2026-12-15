/**
 * Consent and policy settings (CLAUDE.md, section 6).
 *
 * The policy version is part of every future consent record: when it changes,
 * visitors are asked again. Release 2 adds the consent categories and the
 * banner texts here, so that one file defines what visitors agree to.
 */
export const policy = {
  version: '1.0',
  /** Date the current version took effect (YYYY-MM-DD). */
  effective: '2026-12-15',
} as const;
