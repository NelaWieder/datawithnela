---
id: '0009'
title: 'First-party statistics as daily counts, next to GA4'
summary: 'After consent to Statistics, the site also counts page views and events on its own server, as daily totals with no identifier. Comparing these counts with Google Analytics shows how reliable each source is.'
status: accepted
date: 2026-12-19
topic: measurement
---

# ADR-0009: First-party statistics as daily counts, next to GA4

## Context

Google Analytics 4 is the reference tool for product analytics, but its
numbers are not ground truth: browsers and extensions block it, Consent Mode
Basic sends nothing without consent, and GA4 applies its own processing
(thresholds, sessions, modelling). A product analyst should be able to say how
far a GA4 report can be trusted. The Lab answers that with a second,
independent measurement of the same events (CLAUDE.md, section 7, R6).

Conditions set before the design:

1. First-party statistics run only after consent to Statistics, the same
   consent as GA4 (decision of 2026-12-15).
2. The same data contract as GA4: the events of `src/data/tracking-plan.ts`,
   plus page views. The exception is speed measurements, which go to GA4 only
   (ADR-0013).
3. Nothing that could single out a visitor: no identifier, no IP address,
   no user agent, no query string.

## Decision

- The browser sends the events that go to the dataLayer, and the page
  view, to `POST /api/events` on the site's own Worker, only while GTM runs
  with consent and the stored decision still grants Statistics.
- The Worker stores **daily counts only** in D1 table `site_events`: day,
  event, page, a `detail` made of the parameters that have a fixed list of
  values in the tracking plan, and hits. Free-text parameters are dropped,
  and unknown pages are counted as `(other)`, so the table stays at a few
  hundred rows a day.
- The endpoint uses the same checks as `/api/consent` (method, Origin,
  content type, size, strict schema).
- A **daily write budget** (`worker/budget.ts`, table `write_budget`) caps
  this counter and the AI agent log at 10,000 counted hits a day each. A hit
  costs two writes, so both together use at most 40% of D1's 100,000 free
  daily writes and consent records always have room. Checking the budget
  reads one row, so it stays cheap. This also closes a gap in ADR-0007:
  anyone can send requests claiming to be a bot.
- Counts are deleted after 25 months, like the AI agent log.

## Alternatives considered

- **Event-level rows with a session or visitor ID.** Would allow funnels and
  sessions, but creates a pseudonymous profile of each visitor, more than the
  comparison needs. Rejected.
- **Cloudflare Web Analytics.** It sets no cookies, but it is a third-party
  script that reads data from the browser. Under EDPB Guidelines 2/2023 such
  reading may need consent too, so having no cookies does not settle the
  question. It also cannot use the data contract. Rejected.
- **Counting on the server from page requests, without consent.** Would not
  be blocked by extensions, but it measures requests, not reading, and it
  would contradict the decision that own analytics runs only with consent.
  The server-side view already exists as Cloudflare's aggregate traffic
  statistics.

## Consequences and trade-offs

- The comparison with GA4 is at the level of daily totals per event and page:
  enough to measure the gap, not to explain individual sessions.
- Blocking extensions that block `/api/events` too will lower both counts;
  the gap then shows only what GA4 loses on its own.
- An abusive script can inflate counts, but it cannot add rows beyond the
  known pages and values, nor use up the database's writes. Once a budget is
  spent, the rest of that day is not counted, so the comparison with GA4
  must leave such days out (they are listed in `write_budget`).
- The WAF rate limiting rule should cover `/api/events` as well as
  `/api/consent` (docs/operations.md).

## How we verify it

- `worker/events.test.ts`: allowed requests add one to a daily count; other
  origins, methods, bodies and oversized requests write nothing; free text
  and unknown pages are never stored; the cron job deletes old counts.
- `worker/budget.test.ts`: the budget runs on SQLite, the engine of D1:
  allowed hits until the daily limit, then none; separate budgets per counter
  and day.
- `tests/site-events-contract.test.ts`: the table has exactly five aggregate
  columns and none that could hold an identifier, IP address or timestamp.
- `tests/consent.spec.ts`: no request to `/api/events` before consent or
  after rejection; a page view after consent; nothing after withdrawal.
