---
id: '0004'
title: 'A site without analytics first, then measurement in layers'
summary: 'The first version was built to measure nothing and to store nothing on the visitor’s device on its own. Each measurement tool is added separately, together with consent handling and a test that proves it.'
status: accepted
date: 2026-12-15
topic: measurement
---

# ADR-0004: A site without analytics first, then measurement in layers

**Update (22 December 2026):** Release 1 was built without analytics but was
not published on its own. The next layers were added before publication, so the
sentences below about the first weeks without data describe the original plan.
Consent and GA4, session recordings (Mouseflow instead of Clarity, ADR-0006),
first-party counters and the AI agent log are in place. Server-side GTM and
BigQuery are still ahead. The theme is now stored as described in ADR-0008.

## Context

The site is meant to show how I design privacy-first measurement. The fastest
route to data would be to paste in a GA4 tag and an off-the-shelf cookie banner
on launch day. That shortcut, however, brings in exactly the problems I help
solve at work:

- a banner managed through GTM starts the container before the visitor has
  decided, so the first requests to Google domains leave without consent,
- without a server-side record of each decision, consent cannot be
  demonstrated (Article 7(1) GDPR),
- several tools added at once make it hard to check which of them writes to
  the device and on what basis (Article 399 of the Polish Electronic
  Communications Law, Article 5(3) of the ePrivacy Directive).

Traffic is also very low at launch, so the first weeks of data would not
support any conclusions anyway.

## Decision

- Release 1 publishes the CV in two languages **with no analytics at all**: no
  tags, pixels, third-party scripts or custom events.
- The only thing stored on the device is the chosen theme (`localStorage`),
  and only after the visitor switches it. By default the site follows the
  system setting and stores nothing.
- The site sends no requests outside its own domain. Fonts are self-hosted.
- Measurement is added in layers, each with its own release, ADR and test:
  consent and GA4 in Basic mode (R2), Microsoft Clarity behind a separate
  consent (R3), server-side GTM (R4), analysis in BigQuery (R5), first-party
  analytics and an AI agent log (R6).

## Alternatives considered

- **GA4 with an off-the-shelf banner from day one.** Provides data from the
  start, but at this traffic level the data is worth little, while the legal
  and reputational risk is real. A site about trustworthy data cannot begin
  with measurement it cannot justify.
- **Cloudflare Web Analytics.** It sets no cookies, but it adds a script
  loaded from an external domain and one more vendor to document. I prefer
  to start from a state where the site sends nothing and to add tools
  deliberately.
- **No measurement, permanently.** Simplest, but the Lab exists to show how
  to build measurement well, not how to avoid it.

## Consequences and trade-offs

- For the first weeks I do not know who visits the site or which sections
  they read. Overall traffic volume is visible in the Cloudflare dashboard,
  which counts requests on the server side, with no code in the browser.
- There will be no baseline from before consent handling. At this traffic
  level, such a comparison would not be statistically meaningful anyway.
- Every later release must keep the R1 promise for visitors who do not
  consent: nothing stored outside the Necessary category and no requests to
  analytics domains.

## How we verify it

- The Playwright test `tests/privacy.spec.ts` runs in CI on every change: on
  `/pl/` and `/en/`, before any interaction, there are no cookies, no
  `localStorage` or `sessionStorage` entries and no requests to other
  domains. After the theme switch, the only stored key is `theme`.
- The test was checked in the failing direction: a deliberately added
  `localStorage` write turns it red.
