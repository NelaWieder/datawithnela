---
id: '0005'
title: 'A privacy policy generated from data and guarded in CI'
summary: 'The privacy policy is not written by hand in a template. It is built from the same files that describe the tools on the site. A new tool does not pass the tests until it is described, and every change to the text gets a new version number.'
status: accepted
date: 2026-12-18
featured: true
---

# ADR-0005: A privacy policy generated from data and guarded in CI

## Context

A privacy policy has to state specific facts: the purposes and legal bases of
processing, retention periods, recipients, transfers outside the EEA and the
data subject's rights (Articles 13 and 14 GDPR), as well as every piece of
information stored on the visitor's device (Article 399 of the Polish
Electronic Communications Law, Article 5(3) of the ePrivacy Directive). It also
has to be concise and written in plain language (Article 12 GDPR).

In practice, policies most often drift away from reality: someone adds a tag
in GTM or a new tool, and the policy text stays the same. Tools will be added
to this site release by release (GA4, Clarity, server-side GTM, first-party
analytics), so the risk is real.

## Decision

- Everything that describes processing lives in typed data files:
  `src/data/processing.ts` (purposes, data, legal bases, retention, data
  source), `src/data/vendors.ts` (recipients, their role, transfers, domains,
  device storage) and `src/data/consent-config.ts` (versions and change
  history). The policy page only renders them.
- General text (rights, complaints, contact) lives in
  `src/content/privacy.yaml`. Sentences that depend on whether the site asks
  for consent carry an `onlyIf` marker, so "the site shows no cookie banner"
  disappears by itself once the first consent-based purpose is added.
- Policy versions are MAJOR.MINOR. Each version stores a fingerprint (hash) of
  the content and a separate fingerprint of the structure: what is processed,
  by whom and on which basis. A structural change requires a new major version
  and, from Release 2, asking for consent again.
- Recipients are described by their actual role: a processor under a data
  processing agreement, or a separate controller. A personal Gmail mailbox is
  not covered by a processing agreement, so Google is described as a separate
  controller rather than a company I "entrust" data to.

## Alternatives considered

- **A policy generator or an off-the-shelf CMP with a cookie scanner.** Quick
  to start, but a scanner only sees cookies in the browser, not purposes, legal
  bases or email forwarding. The text would be generic and would not say what
  this site actually does.
- **The policy as plain Markdown.** The easiest to write and read, but nothing
  keeps it in step with the code.
- **A full record of processing activities (Article 30 GDPR).** An individual
  running a site of this scale is not required to keep one. `processing.ts` is
  a simplified public version of it, sufficient for the policy.

## Consequences and trade-offs

- Adding a tool takes a few steps in the data and a new policy version. The
  steps are listed in `docs/privacy-policy.md`, and `npm run
policy:fingerprint` says which kind of version is needed.
- Every text correction, even a typo, needs a new minor version. This is
  deliberate: the change history is complete and public.
- Tests cannot check whether a description is legally accurate, for example
  whether a vendor is still certified under the Data Privacy Framework. That
  remains a review step before every release.

## How we verify it

- `tests/policy.test.ts`: every recipient has a documented purpose,
  consent-based processing names its consent category, storage outside the
  necessary category has a consent-based purpose, and the fingerprint of the
  current version matches the content. A structural change without a new major
  version fails.
- `tests/privacy.spec.ts`: every item the browser stores and every domain it
  contacts must be described in `vendors.ts`.
- Negative test: changing the text in `privacy.yaml` without a new version
  fails, and the error message gives the fingerprint to record.
