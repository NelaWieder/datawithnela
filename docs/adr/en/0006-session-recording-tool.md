---
id: '0006'
title: 'Choosing a session recording tool: not Microsoft Clarity'
summary: 'Recordings must not feed anyone’s advertising profiles. Clarity’s terms allow Microsoft to do exactly that, so the site uses Mouseflow, which processes data only on my instructions.'
status: accepted
date: 2026-12-18
featured: false
---

# ADR-0006: Choosing a session recording tool: not Microsoft Clarity

## Context

ADR-0001 gives session recordings their own consent and assumed Microsoft
Clarity as the tool. Before implementing it (Release 3), I read the Clarity
Terms of Use. Section 4.4(c) says that the site owner and Microsoft are
**independent controllers** of the personal data, that neither is a
processor, and that Microsoft may use the data it collects through Clarity
"for any purpose" under its own privacy statement, including to "create user
profiles for purposes that include advertising". The site must also tell
visitors that Microsoft collects data "to provide Microsoft Advertising".

A visitor who agrees to have one visit recorded on a CV site would not expect
that recording to contribute to advertising profiles. Consent to such a use
would have to be asked for separately and explicitly, and the Lab exists to
show the opposite: measurement whose every recipient acts on the site owner's
instructions.

Requirements for the tool:

1. It processes data as a **processor** under a data processing agreement
   (Article 28 GDPR), not for its own purposes.
2. Data is stored in the EU, with transfer safeguards for any access from
   outside the EEA.
3. A free plan that covers this site's traffic (budget: zero).
4. The script can be fully blocked until consent (hard block, ADR-0001) and
   masks page content.
5. No server to run (a VPS was rejected in CLAUDE.md).

## Decision

- **Microsoft Clarity is rejected** for this site.
- **Mouseflow is chosen** (decided on 2026-12-19). Free plan: 500 sessions a month, one month
  of data history; EU customer data stored in the EU; data processing
  agreement). It is a dedicated recording and heatmap tool, and one month of
  retention is a privacy advantage, not a limit, at this traffic.
- **PostHog Cloud EU** stays the fallback (free plan: 5,000 recordings a
  month; EU cloud chosen at sign-up; PostHog, Inc. acts as processor under
  its DPA, with the EU-US Data Privacy Framework and standard contractual
  clauses) if Mouseflow's terms turn out different from what is described
  here.
- Until Release 3 ships, the banner offers no recordings category: a switch
  for a tool that is not installed would not be honest.

Before implementation, the chosen vendor's current DPA, sub-processor list,
cookies and consent mechanism are verified on its own pages and recorded in
`src/data/vendors.ts`.

## Alternatives considered

| Option                            | Role under GDPR                             | Data location                                 | Free plan                   | Assessment                                          |
| :-------------------------------- | :------------------------------------------ | :-------------------------------------------- | :-------------------------- | :-------------------------------------------------- |
| Microsoft Clarity                 | Independent controller; ad profiles allowed | Microsoft data centres                        | Unlimited                   | Rejected: conflicts with the purpose of the site    |
| Mouseflow                         | Processor (DPA)                             | EU for EU customers; US affiliate for support | 500 sessions/month, 1 month | Chosen                                              |
| PostHog Cloud EU                  | Processor (DPA, PostHog, Inc.)              | EU cloud; US sub-processors under DPF/SCC     | 5,000 recordings/month      | Fallback; also a product analytics platform         |
| Hotjar (Contentsquare)            | Processor                                   | Ireland                                       | Free plan on Contentsquare  | Broader marketing platform than needed              |
| Self-hosted (OpenReplay, PostHog) | No third party                              | Own server                                    | Software free, server not   | Best for privacy, but needs a server (VPS rejected) |
| No recordings                     | None                                        | None                                          | n/a                         | Always acceptable; the Lab would then explain why   |

## Consequences and trade-offs

- Release 2 ships with two categories; Release 3 adds Mouseflow as the third.
- Mouseflow keeps US support access, as would the fallback, so the
  policy will name the transfer safeguards, as it does for Cloudflare and
  Google.
- At this traffic, recordings serve qualitative insight (usability), not
  statistics. A small free quota is enough.

## How we verify it

ADR-0001 is accepted together with the Release 3 tests: consent to Statistics only means no request to the
recording tool's domains; consent to recordings loads its script; after
withdrawal the next page view loads nothing. The vendor's legal role and
transfers are checked against its current terms before the policy is updated.

On 2026-12-20 Mouseflow support confirmed in writing (support chat) that this
account is hosted only in the EU data centre, isolated from the US one, and
that Mouseflow does not collect or store IP addresses.
