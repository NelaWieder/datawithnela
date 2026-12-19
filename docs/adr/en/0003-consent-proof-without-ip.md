---
id: '0003'
title: 'Proof of consent without IP address or user agent'
summary: 'Every consent decision is recorded so it can be demonstrated, but without the IP address or browser details. If recording fails, the site still works and the visitor’s choice applies immediately.'
status: accepted
date: 2026-12-15
featured: true
---

# ADR-0003: Proof of consent without IP address or user agent

## Context

A controller must be able to demonstrate that a person consented (Article
7(1) GDPR). Off-the-shelf consent tools often store the IP address and user
agent for this, which is data that can link the record to a specific person
and needs protecting in its own right. A site about privacy should not collect
more data to prove consent than it needs.

Records go to Cloudflare D1 through `/api/consent`. The D1 free plan has a
daily write limit, and once it is reached, writes are rejected until midnight
UTC. An outage or the limit must never block the site.

## Decision

- Every decision, including a refusal, is one row in D1. It answers the
  questions of EDPB Guidelines 05/2020 (paragraph 108) and the ICO checklist:
  - who: a random `consent_id` (UUID),
  - when: the decision time by the browser's clock and the receipt time by
    the server's clock, both in UTC,
  - what the visitor was shown: the policy version and a hash of the banner
    text, with the exact text for every hash kept in `docs/consent-banners/`,
  - how: the control used (accept all, reject all, saved settings) and the
    Git commit of the site build, i.e. the public, timestamped code of the
    banner (the CNIL's recommended form of proof),
  - what was chosen: the state of each category, the language and the type
    of action (first choice, update, withdrawal).
- Merely pointing to a correct website configuration is not enough proof
  (EDPB, paragraph 108), which is why text and code versions are recorded.
- **No IP address, user agent or fingerprint.** The `consent_id` is
  pseudonymous data: visitors see it in their privacy settings and can refer
  to it.
- A choice (a refusal too) is valid for 6 months, after which the site asks
  again (CNIL good practice).
- Proof is kept for 3 years from the decision, also after withdrawal. It
  must exist for as long as claims or proceedings about the consent are
  possible (DSK guidance, Orientierungshilfe Werbung, section 3.7). The
  legal basis for keeping it is Article 6(1)(c) in conjunction with Article
  7(1) GDPR, not the consent itself. After that, a cron job deletes the rows.
- **Fail-open for the visitor:** if `/api/consent` does not respond, the
  choice is stored locally and applies immediately. A refusal always works,
  regardless of the API. The record is marked as pending and retried once on
  the next page view.
- The endpoint is protected by Zod schema validation, an `Origin` header
  check, a Cloudflare WAF rate limiting rule and idempotency on the pair
  `consent_id` + decision time.

## Alternatives considered

- **Recording IP address and user agent.** Common practice, but it adds
  personal data without a clear need. A pseudonymous identifier is enough to
  link a decision to the browser that made it.
- **No server-side record.** Simplest, but leaves no proof of consent.
- **Fail-closed: blocking the site until the record is stored.** More
  complete evidence, but a D1 outage would cut visitors off from the CV.

## Consequences and trade-offs

- An API outage or an exhausted limit creates a gap in the evidence. This is
  a known, documented risk, reduced by one retry.
- The `consent_id` does not identify a person, so it cannot prove exactly
  who consented. It proves that a given browser made a given decision for a
  given banner version, which is enough to demonstrate consent.
- The acceptance rate is calculated from D1, because GA4 in Basic mode does
  not see refusals (ADR-0002).

## How we verify it

Accepted in Release 2. Tests in CI:

- a contract test (`tests/consent-contract.test.ts`): the D1 table columns
  are exactly the fields the API accepts, and none can hold an IP address,
  a user agent or a browser fingerprint,
- API tests (`worker/consent.test.ts`): unknown fields, invalid values, a
  foreign `Origin` and dates outside the retention period are rejected, and
  the stored values contain neither the IP address nor the user agent from
  the request headers,
- fail-open tests (`tests/consent.spec.ts`): when `/api/consent` fails, the
  banner closes, the choice applies immediately, and the record is retried
  exactly once on the next page view.
