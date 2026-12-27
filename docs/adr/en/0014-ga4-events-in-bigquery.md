---
id: '0014'
title: 'GA4 events copied to BigQuery for 60 days'
summary: 'Ready-made reports do not answer every question about the site. A daily copy of the events goes to my own database in the EU, only for people who consented to Statistics, and disappears after 60 days.'
status: accepted
date: 2026-12-23
topic: measurement
---

# ADR-0014: GA4 events copied to BigQuery for 60 days

## Context

GA4 reports show totals, but some questions need single events: what happens
during one visit, how many page views GA4 misses compared with the site's own
counters (ADR-0009), or which speed results were sent twice (ADR-0013). Google
can copy the events to BigQuery, a database queried with SQL. It does not copy
events from before the export was switched on, so a later start means data that
can never be recovered.

The copy also changes something for visitors. In BigQuery I see individual
events with a pseudonymous identifier, not only totals.

## Decision

- GA4 exports its events to BigQuery once a day. The database is in the EU.
- The copy expires after 60 days, close to the 2 months set in GA4.
- The BigQuery sandbox is used, without a payment card. It costs nothing and
  cannot run up a bill.
- The purpose is still Statistics, so there is no new consent category. The
  recipient and the access to single events are new, so the banner and the
  policy say so. This is published before the export is switched on.
- The change is part of policy 3.0, together with the speed measurement
  (ADR-0013), so the site asks for consent once instead of twice.
- Only totals are published, and never for groups of fewer than 10 sessions.

## Alternatives considered

- **GA4 reports and explorations only.** No additional copy of the data, but
  no SQL, no comparison of two sources and limited access to single visits.
- **BigQuery after server-side GTM.** That was the original order of releases.
  It would lose several weeks of events that cannot be exported later.
- **A paid project with streaming export.** Data within minutes, but it needs a
  card, and this site does not need data faster than once a day.

## Consequences and trade-offs

- One more place holds event-level data, and one more agreement covers it.
- Tables disappear after 60 days, so any result worth keeping has to be saved
  as a total. Raw events are never copied, because a copy starts a new 60 days.
- The sandbox cannot delete single rows. A request to erase data removes the
  whole tables of the days concerned.
- Google's help pages do not agree on whether the export works without a
  payment method. If it does not, the export stays off, the policy is corrected
  and the decision is reviewed.

## How we verify it

- `tests/policy.test.ts`: Google Cloud is a named recipient, and the policy and
  banner state where the copy is kept and for how long.
- `tests/consent.spec.ts` and `tests/privacy.spec.ts`: the browser contacts no
  new domain and stores nothing new.
- By hand, after the first export: the dataset is in the `EU` location, its
  tables expire after 60 days and every event carries consent to statistics
  (`docs/bigquery-setup.md`).
