---
id: '0008'
title: 'A theme from the system setting, remembered only with consent'
summary: 'The site matches the light or dark theme to the device setting without storing anything. A theme switched by hand lasts for the visit, and is remembered between visits only with consent to Preferences.'
status: accepted
date: 2026-12-19
featured: false
---

# ADR-0008: A theme from the system setting, remembered only with consent

## Context

The theme switch stored the choice permanently in `localStorage` as strictly
necessary. That classification is weak: the theme is not needed for the site
to work. The Article 29 Working Party (Opinion 04/2012, section 3.6) exempts
user interface settings from consent, but as a rule only for the session,
unless the user clearly agrees to longer storage.

The project's principle: a good visitor experience with no compromise on
privacy. We do not drop features; we build them with full respect for the
visitor.

## Decision

Three levels:

1. **No choice:** the theme follows `prefers-color-scheme`. The browser
   matches the system setting against the CSS on the device. Nothing is
   stored or sent, so there is no access to the device under Article 5(3)
   ePrivacy (EDPB 2/2023, paragraph 44).
2. **Manual choice:** stored in `sessionStorage`, category Necessary. It is
   gone when the browser closes.
3. **Consent to Preferences:** the same choice is also stored in
   `localStorage`. A refusal or withdrawal removes it at once.

A new consent category, Preferences, has its own switch and its own
`preferences` field in the proof of consent (migration `0003`).

## Alternatives considered

- **Keep permanent storage as necessary.** Simplest, with the weakest legal
  footing.
- **Session only, no category.** Lawful and shorter, but a worse experience
  for returning visitors.
- **Send the mode to the server (the `Sec-CH-Prefers-Color-Scheme` header).**
  Rejected: that is access to information on the device, and it adds nothing
  CSS cannot do.

## Consequences and trade-offs

- The banner has a third category, so it is slightly longer.
- Without consent to Preferences, a visitor picks the theme again on the next
  visit. The default theme already matches their system setting.
- The `theme_mode` parameter reaches GA4 only with consent to Statistics, as
  before.

## How we verify it

- Playwright test: without consent, the switch stores the theme only in
  `sessionStorage`.
- Playwright test: with consent to Preferences the theme is in `localStorage`,
  and it is removed when consent is withdrawn.
- Contract test: the `consent_log` columns after all migrations match the API
  fields.
