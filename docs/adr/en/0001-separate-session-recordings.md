---
id: '0001'
title: 'Session recordings separated from statistics'
summary: 'Consenting to statistics is not consenting to having your visit recorded. Session recordings therefore have their own consent, and without it their script is never loaded.'
status: accepted
date: 2026-12-15
topic: consent
---

# ADR-0001: Session recordings separated from statistics

## Context

Most implementations put session recordings and heatmaps in the same category as statistics. They are two different levels of intrusion. Statistics tell how many people opened a page and what they clicked. A recording replays one person's cursor movements, scrolling and steps, so it reveals far more about them. Consent that must be informed and specific (Article 4(11) GDPR) should not bundle both purposes behind one switch.

I first planned to use Microsoft Clarity, which reads the consent to statistics meant for Google. That consent would therefore have switched on the recordings as well. The tool is now Mouseflow (ADR-0006), and the rule has stayed the same.

## Decision

- Session recordings and heatmaps have their own consent category.
- **Hard block:** without consent to this category, the recording script is not downloaded. Consent to Statistics does not start it.
- Withdrawing consent is as easy as giving it. It ends the recording and removes the Mouseflow cookies.

## Alternatives considered

- **One "Statistics" category.** A simpler banner, but a visitor cannot accept statistics alone.
- **A script that always loads, in a limited mode without consent.** Less code, but a recording tool would run for people who said no.
- **No recordings.** The safest option, but the Lab exists to show how to run such a tool responsibly.

## Consequences and trade-offs

- Visitors have one more decision to make in the banner.
- There will be fewer recordings. At this traffic level they serve qualitative insight, not statistics.

## How we verify it

Tests in `tests/consent.spec.ts`:

- a refusal, or consent to Statistics only: no requests to Mouseflow domains,
- consent to recordings: the script loads, and after consent is withdrawn it does not load on the next page view.
