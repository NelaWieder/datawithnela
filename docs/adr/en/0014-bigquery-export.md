---
id: '0014'
title: 'GA4 events in BigQuery, kept for 60 days'
summary: 'Google Analytics answers the common questions, but not every question about this site. A daily copy of its events in a database in the EU lets me ask my own in SQL. The copy deletes itself after 60 days.'
status: accepted
date: 2026-12-23
featured: false
---

# ADR-0014: GA4 events in BigQuery, kept for 60 days

## Context

GA4 reports show ready-made totals. They do not say, for example, which parts of
the CV were opened within one visit, or how many page views GA4 misses compared
with the site's own counts (ADR-0009). That needs the individual events.

GA4 can copy its events to BigQuery, Google's database, free of charge. The copy
starts on the day it is switched on: earlier events are never added. The original
plan put server-side GTM first, so every week of building it would have been a
week of events lost.

## Decision

- The export is switched on right after GA4 is verified in production, before
  server-side GTM.
- BigQuery runs in **sandbox** mode, without a payment card. Its tables expire
  after 60 days, which matches the 2 months set in GA4 and needs no job of its
  own.
- Location **EU** (Belgium or the Netherlands), daily export only, no streaming
  and no advertising identifiers.
- Only aggregate results are kept longer or published. Groups smaller than 10
  sessions are not published, because with little traffic they could point to a
  single visit.
- The purpose and the consent stay the same (Statistics), but there is a new
  recipient. The policy describes it from version 3.0, together with the speed
  measurement (ADR-0013), so visitors are asked for consent once, not twice.

## Alternatives considered

- **Server-side GTM first.** The original order. It has little to improve here
  (one recipient, no advertising) and delays the only data that cannot be
  recovered later.
- **BigQuery with billing enabled.** Allows streaming, deleting single rows and
  longer retention, but needs a card and removes the automatic limit on both cost
  and retention.
- **Only GA4 Explorations.** No new recipient, but no way to join the events with
  the site's own counts and no SQL that others can check.

## Consequences and trade-offs

- I can see individual events with a pseudonymous identifier, not only totals.
  The policy says so plainly.
- The sandbox cannot delete single rows. When someone asks for their events to be
  deleted, the whole tables for the days of their visits are removed.
- Copying a table inside BigQuery starts a new 60-day period, so raw events are
  never copied, only aggregates.
- People who declined Statistics are not in the data. Acceptance rates still come
  from the consent log in D1 (ADR-0003).
- Google's help pages are not consistent on whether the export needs a payment
  method. If it does not start without one, this decision is revisited instead of
  adding a card.

## How we verify it

- `tests/policy.test.ts`: the policy cannot name a recipient without a purpose,
  and a new recipient requires a new major version.
- [BigQuery setup](https://github.com/NelaWieder/datawithnela/blob/main/docs/bigquery-setup.md)
  lists the manual checks: location, expiry date, and a query showing that every
  event carries consent and belongs to the measurement plan.
