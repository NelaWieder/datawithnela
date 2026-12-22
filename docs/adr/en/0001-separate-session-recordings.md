---
id: '0001'
title: 'Session recordings separated from statistics'
summary: 'Consenting to statistics is not consenting to having your visit recorded. Session recordings therefore have their own consent, and without it their script is never loaded.'
status: accepted
date: 2026-12-15
featured: true
---

# ADR-0001: Session recordings separated from statistics

**Update (19 December 2026):** accepted. The recording tool is Mouseflow
instead of Clarity (ADR-0006), and "Clarity" in the text below now means the
recording tool. Mouseflow does not read Google Consent Mode signals, so the
trap described here does not apply to it, but the rule stays the same: a
separate consent and a hard block on the script. The tests in
`tests/consent.spec.ts` guard it.

## Context

Most implementations put session recordings and heatmaps in the same category
as statistics. They are two different levels of intrusion. Statistics tell how
many people opened a page and what they clicked. A recording replays one
person's cursor movements, scrolling and steps, so it reveals far more about
them. Consent that must be informed and specific (Article 4(11) GDPR) should
not bundle both purposes behind one switch.

We plan to use Microsoft Clarity for recordings. Two of its properties make
separate consent harder:

- Clarity reads Google Consent Mode signals on its own, including
  `analytics_storage`. Consent to statistics for GA4 would therefore switch
  Clarity on fully, without a separate decision by the visitor.
- When consent is denied, Clarity does not stop. It switches to a cookieless
  mode with limited tracking, and the script keeps running in the browser.

## Decision

- Session recordings and heatmaps are a separate, third consent category,
  next to Necessary and Statistics.
- **Hard block:** the Clarity script is not loaded until the visitor
  consents to this category. Without that consent the browser sends no
  request to Clarity domains.
- After consent, we pass the decision to Clarity through its Consent API
  (`consentv2`), so its state never depends on signals meant for GA4.
- Clarity masks page content in Strict mode.
- Withdrawing consent is as easy as giving it.

## Alternatives considered

- **One "Statistics" category for GA4 and Clarity.** A simpler banner, but
  consent is no longer specific and a visitor cannot accept statistics alone.
- **Always loading Clarity and relying on its no-consent mode.** Less code,
  but a recording script would run for people who said no.
- **Hotjar instead of Clarity.** Similar recording features. One behavioural
  tool is enough, and Clarity is free.
- **No recordings.** The safest option, but the Lab exists to show how to
  run a behavioural tool responsibly.

## Consequences and trade-offs

- The banner has three categories instead of two. That is slightly more to
  decide, but each choice is easy to understand.
- There will be fewer recordings, because they need separate consent. This
  is acceptable: at this traffic level recordings serve qualitative insight,
  not statistics.
- The consent logic has to drive two mechanisms at once: Google Consent Mode
  for GA4 and the Consent API for Clarity.

## How we verify it

The original acceptance condition, a Playwright test in CI:

- consent to Statistics only: no requests to Clarity domains,
- everything declined: no requests to Clarity or Google domains,
- consent to recordings: the Clarity script loads, and after consent is
  withdrawn it does not load on the next page view.
