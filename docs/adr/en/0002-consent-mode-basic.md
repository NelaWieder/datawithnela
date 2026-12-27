---
id: '0002'
title: 'Consent Mode Basic in production, Advanced on staging only'
summary: 'Until a visitor agrees to statistics, the site does not connect to Google. The mode that sends Google signals even without consent will be tested only on a staging site, with synthetic traffic.'
status: accepted
date: 2026-12-15
featured: true
---

# ADR-0002: Consent Mode Basic in production, Advanced on staging only

## Context

Google Consent Mode v2 can be implemented in two ways:

- **Basic:** Google tags load only after consent. Without consent, Google
  receives no data.
- **Advanced:** tags always load and, when consent is denied, send
  cookieless pings. Google uses them to model the missing data.

Behavioural modelling in GA4 requires Advanced mode and traffic thresholds: at
least 1,000 events per day with consent denied for 7 days, and 1,000 daily
users with consent granted on at least 7 of 28 days. A CV site will not reach
those thresholds, so Advanced mode would bring risk without benefit.

## Decision

- Production runs in **Basic** mode: GTM loads only after consent to
  Statistics and immediately receives the stored consent state.
- `ad_storage`, `ad_user_data` and `ad_personalization` are permanently set
  to `denied`, because the site has no marketing category.
- When consent is withdrawn, the site turns on Google's `ga-disable-<ID>`
  switch before it passes the change to GTM. Setting `analytics_storage` to
  `denied` alone would not be enough: a GA4 tag already running would keep
  sending pings without cookies until the page is closed, which is how
  Advanced mode behaves. One exception remains: GA4 sends events in batches,
  so an event collected just before the withdrawal can still leave a few
  seconds after it. Nothing that happens later is collected.
- **Advanced** mode runs only on staging, with synthetic traffic from tests,
  to show on `/lab` how the data differs between the two modes.

## Alternatives considered

- **Advanced in production.** Fuller reports thanks to modelling, but only
  above thresholds this site will not reach. Sending pings to Google without
  consent is also questionable under Article 399 of the Polish Electronic
  Communications Law.
- **No Consent Mode, only blocking GTM.** Simpler, but hits would carry no consent signal, and server-side GTM (R4) relies on it to enforce consent and drop hits without `analytics_storage=granted`.

## Consequences and trade-offs

- GA4 does not see visitors who declined. The acceptance rate is therefore
  calculated only from the consent log in D1 (ADR-0003), never from GA4.
- GA4 reports will undercount visitors without consent and will not be
  modelled. The Lab says so openly.
- Staging needs a separate environment and tagging of test traffic, so it
  never reaches the production GA4 property.

## How we verify it

Accepted in Release 2 for production. The staging part with Advanced mode
arrives with server-side GTM (Release 4). Playwright tests in CI
(`tests/consent.spec.ts`, `tests/privacy.spec.ts`):

- before a decision and after declining: no requests to Google domains,
  also after reloading the page,
- after consent to Statistics: GTM loads, and the first `consent` command in
  `dataLayer` has `analytics_storage: granted` and every advertising signal
  `denied`,
- after consent is withdrawn: `ga-disable` is on, no new events reach the
  `dataLayer`, the GA4 cookies are removed, and GTM does not load on the next
  page.
