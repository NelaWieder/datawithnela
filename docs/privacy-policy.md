# Keeping the privacy policy up to date

The privacy policy at `/pl/polityka-prywatnosci/` and `/en/privacy-policy/` is
generated from data files. Nothing in it is written by hand in a template, so a
tool cannot go live without being described, and the description cannot drift
from the code. See [ADR-0005](adr/en/0005-privacy-policy-as-code.md) for the
reasoning.

## Where each part comes from

| Policy part                                         | Source                                  | GDPR / ePrivacy         |
| :-------------------------------------------------- | :-------------------------------------- | :---------------------- |
| Purposes, data, legal bases, retention, data source | `src/data/processing.ts`                | Art. 13(1)(c–d), 14     |
| Companies receiving data, roles, transfers          | `src/data/vendors.ts` (`vendors`)       | Art. 13(1)(e–f)         |
| Cookies and browser storage                         | `src/data/vendors.ts` (`deviceStorage`) | Art. 399 PKE, Art. 5(3) |
| Version, date, change history                       | `src/data/consent-config.ts`            | Art. 12, 13(3)          |
| Everything else (rights, complaint, contact)        | `src/content/privacy.yaml`              | Art. 13(2), 21, 77      |

## Checklist: adding or changing a tool

Do these steps in the same pull request as the code that adds the tool. CI
blocks the merge until the data and the behaviour agree.

1. **Purpose.** Add or update an entry in `src/data/processing.ts`: what data,
   why, legal basis (with the interest pursued for legitimate interest), how
   long, and which vendors receive it. Processing based on consent must name its
   consent category.
2. **Vendor.** Add the company to `vendors` in `src/data/vendors.ts`: the legal
   entity named in its terms, seat, role (processor under a data processing
   agreement, or separate controller), where it processes data and the transfer
   safeguard, its privacy policy URL, and every host the browser contacts
   (`domains`). Verify these facts on the vendor's current legal pages, not from
   memory.
3. **Device storage.** Add every cookie, `localStorage` and `sessionStorage`
   key to `deviceStorage`, with its category and when it is created. Use the
   browser's developer tools on a preview build to find them all.
4. **Wording.** If the change makes a sentence in `src/content/privacy.yaml`
   untrue, update it. Sentences that depend on whether the site asks for
   consent use `onlyIf`.
5. **Version.** Run `npm run policy:fingerprint`. It says whether the change
   needs a major version (what is processed changed) or a minor one (wording
   only) and prints the fingerprint. Add a new entry on top of `policyHistory`
   in `src/data/consent-config.ts` with the date the release goes live and a
   one-sentence summary in both languages. Never edit a published entry.
6. **Decision record.** A new tool, consent category or page needs an ADR
   (CLAUDE.md, section 2).
7. **Check.** `npm run verify` and `npm run test:e2e` must pass.

## What CI checks

- `tests/policy.test.ts` (unit, `npm test`):
  - every vendor receives data for at least one documented purpose,
  - consent-based purposes name their consent category, and storage outside the
    necessary category is covered by such a purpose,
  - the newest version's fingerprints match the current content, and a change
    to what is processed comes with a new major version.
- `tests/privacy.spec.ts` (browser, `npm run test:e2e`):
  - every cookie and storage key the browser holds is in `deviceStorage`,
  - every host the browser contacts is in a vendor's `domains`,
  - before any interaction, nothing is stored and no other domain is contacted.

## Before each release

- Re-read the policy on the preview build in both languages.
- Check that the vendors' entities, transfer mechanisms and privacy policy URLs
  are still current (for example the status of the EU-US Data Privacy Framework).
- Make sure the effective date of the newest version is the release date.
- Check the settings outside the repository that the policy relies on, listed
  in [`ops/gmail-retention/README.md`](../ops/gmail-retention/README.md): the
  Gmail deletion script and Brevo's log retention.
