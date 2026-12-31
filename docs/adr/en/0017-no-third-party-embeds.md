---
id: '0017'
title: 'No embedded content from other companies'
summary: 'An embedded video, map or font connects the visitor’s browser to another company before they click anything. This site embeds nothing of the kind, and tests and a block in the browser enforce it.'
status: accepted
date: 2026-12-31
---

# ADR-0017: No embedded content from other companies

## Context

The site never had embedded content, and its fonts come from my own domain. That
was a habit, though, not a written rule. The privacy test opened the pages but
did not scroll them, so it would have missed a video that loads only on scroll,
or a `preconnect` hint. Nothing would have stopped a video added in Google Tag
Manager either, because the container is outside the repository.

The Court of Justice of the EU (C-40/17, Fashion ID) held that the owner of a
site can be a joint controller of the data that an embedded element collects and
passes to its provider. The sources are in the Lab article
(`docs/lab/en/embeds.md`).

## Decision

- The site embeds no videos, maps, widgets, frames or fonts from other
  companies' servers. Its own file, a screenshot or a plain link replaces them.
- A test goes through every page, including what has not loaded yet.
- The CSP header gains `frame-src 'none'` and `media-src 'self'`. The browser
  refuses a frame or a video no matter who added it.
- An exception needs a new ADR, an entry in `src/data/vendors.ts`, a new policy
  version, a preview from the site's own server and loading only after consent.

## Alternatives considered

- **YouTube's privacy-enhanced mode (`youtube-nocookie.com`).** It limits
  cookies, but still connects to Google before the video is played.
- **A preview, with the video after a click.** A good solution when a video is
  needed. Here it is not, so this would be spare code and a spare consent
  category.
- **A full CSP listing the allowed scripts, images and connections.** It would
  stop pixels added in Tag Manager too. It means maintaining a list of domains
  for Google, Mouseflow and GTM Preview, and a mistake silently breaks the
  measurement. A separate change, to consider with server-side GTM (R4).

## Consequences and trade-offs

- The Power BI report stays a gallery of screenshots, without interactivity.
- A script or a pixel added in Tag Manager can still load after consent. That is
  why connections are checked by hand each time the container is published
  (`docs/gtm-setup.md`).
- Google's documentation requires `frame-src` for GA4 only with advertising
  features, which are off here. Turning them on would mean revising this record.

## How we verify it

- `tests/privacy.spec.ts`: with its panels expanded and scrolled to the end, no
  page holds embedded content or connects to another domain.
- `tests/consent.spec.ts`: the same after a refusal and after a withdrawal.
- `tests/embeds.spec.ts`: the scanner catches seven examples, and a browser given
  the header from `public/_headers` refuses a video that loads without it.
- `tests/security-headers.test.ts`: the header cannot disappear in a later edit.
- On the live site: `SITE_URL=https://datawithnela.com npx playwright test
tests/privacy.spec.ts`, which sends nothing to analytics.
