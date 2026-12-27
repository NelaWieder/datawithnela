---
id: '0013'
title: 'Speed measured in real visits, only after consent'
summary: 'A lab test shows whether the site can be fast. Whether it is fast on visitors’ phones is measured for people who consented to Statistics, with the same Google Analytics and no additional company.'
status: accepted
date: 2026-12-22
topic: measurement
---

# ADR-0013: Speed measured in real visits, only after consent

## Context

Lighthouse in CI measures every page before it is published, but on a single
simulated phone. It does not show how the site behaves on a weaker device or a
slow network. Google describes that with three Core Web Vitals: LCP (when the
main content appears), INP (how quickly the page reacts to a click) and CLS
(whether the layout jumps). Chrome's public report (CrUX) covers only sites with
more traffic, so this site may not be in it.

After the first deployment Cloudflare added its Web Analytics script to the
pages by default. It measures these metrics, but it ran before consent. It has
been switched off.

## Decision

- Google's `web-vitals` library takes the measurements. It is installed in the
  repository and served from this domain, so no other company is involved. It
  is downloaded only after consent to Statistics; nobody else downloads
  anything.
- Results go to GA4 as the `web_vitals` event of the measurement plan: the
  metric's name, its value, its rating and a random measurement number.
- This is a new purpose, so the banner and the privacy policy describe it, and
  the policy gets major version 3.0. The site asks for consent again.
- The first-party counter (ADR-0009) does not record speed. Results are sent
  several at a time when a page is left and could use up the request limit on
  `/api/*`, which the proof of consent shares.

## Alternatives considered

- **Cloudflare Web Analytics.** Ready to use, but it is one more recipient of
  data and a script that would also have to wait for consent.
- **Lighthouse and CrUX only.** No measurement in the browser at all, but
  Lighthouse does not know real devices and CrUX needs more traffic.
- **A web-vitals template in GTM.** Less code on the site, but the measurement
  would sit outside the repository, the measurement plan and the tests.

## Consequences and trade-offs

- The results describe only people who consented to Statistics, and at low
  traffic they are indicative. Not every browser can measure INP and CLS.
- Standard GA4 reports have no percentiles. Google's threshold (75% of visits
  with a good result) is therefore checked as the share of events rated `good`.
- A result can be sent more than once from one page view when it gets worse.
  `metric_id` allows removing the repeats in BigQuery (Release 5).

## How we verify it

- `tests/consent.spec.ts`: without consent and after a refusal the library is
  not downloaded; after consent the event has exactly the planned parameters;
  after a withdrawal nothing reaches the `dataLayer`.
- `tests/gtm-event.test.ts`: the generated GTM tag sends the event with the same
  parameters.
- `worker/events.test.ts`: the first-party counter refuses `web_vitals`.
