---
title: 'Three sources of data, because none of them sees everything'
summary: 'Google Analytics knows nothing about people who refused, and some browsers block it. So I count the same visits a second time myself, and keep consents in a separate database.'
---

# Three sources of data, because none of them sees everything

## What each source can answer

| Question                                      | Google Analytics 4 | Own counters | Decision log |
| :-------------------------------------------- | :----------------- | :----------- | :----------- |
| Which parts of the CV do people open?         | **yes**            | **yes**      | no           |
| What happened during a single visit?          | **yes**            | no           | no           |
| How fast is the site for real people?         | **yes**            | no           | no           |
| How many visits count when Google is blocked? | no                 | **yes**      | no           |
| How many people refused?                      | no                 | no           | **yes**      |

GA4 and my own counters run only after consent to statistics. The decision log records every choice made in the banner, but it does not know what anyone did on the site afterwards.

## First the question, then the event

On a site this small, it is easy to measure everything and use none of it. I did the opposite: an event enters the plan only when I know which decision it will help me make. Four made it:

- **`select_content`**: which parts of the CV are worth expanding, and which can stay short.
- **`contact_email_copy`**: whether anyone wants to get in touch. GA4 measures clicks on the address by itself, but not copying it.
- **`ui_preference_change`**: whether the dark theme and the English version are used enough to keep developing them.
- **`web_vitals`**: whether the site is fast on real devices.

I did not add scrolling, downloads or clicks on external links, because GA4 collects them by itself and they would be counted twice. A change of consent is not an event in the reports either. GA4 does not see refusals, so it would show a consent rate that looks excellent and is wrong.

The code enforces the plan. An event that is not on the list, or has a different parameter, does not pass the tests, so the reports cannot drift away from the documentation.

> **What it costs me.** I cannot answer a question outside the plan in retrospect. I have to add an event and start collecting from zero.

## How much does Google Analytics miss? I count twice to find out

Some browsers and extensions block Google Analytics even for people who agreed to it. GA4 alone cannot tell me how many visits disappear that way. So after the same consent, the site sends the same events to my own server as well, which adds one to a daily counter. This is an example row, with invented values:

| Field    | Value                           | What it tells me                        |
| :------- | :------------------------------ | :-------------------------------------- |
| `day`    | `2027-01-01`                    | the day, without the time               |
| `event`  | `select_content`                | what happened                           |
| `path`   | `/en/`                          | on which page                           |
| `detail` | `content_type=project_details…` | what kind of content, from a fixed list |
| `hits`   | `7`                             | how many times that day                 |

That is the whole record. It has no identifier of a person or a session, so nobody's visit can be reconstructed from it. If the counter shows 7 and GA4 shows 5 for the same day, I will see how much Google missed.

> **What it costs me.** I see the size of the gap, but not what caused it in any single visit. An extension that blocks my address too lowers both numbers. There is no comparison yet: the site is new and there is too little data.

## I changed the order of work, because lost data cannot be recovered

GA4's standard reports show totals. To ask about single events, I need a copy of them in BigQuery, a database queried in SQL. The plan was to start the export later, after moving measurement to my own server (server-side GTM).

But Google copies only the events collected after the export is switched on. Every week of waiting is a week of data that will never exist. So I changed the order and switched on the export on 27 December 2026.

First I described it in the banner and the privacy policy, because in BigQuery I see single events with a random identifier, not just totals. I combined this with another new purpose, measuring speed, so the site asked for consent again once rather than twice.

> **What it costs me.** I use the free tier with no payment card, so I will pay nothing, but every table disappears after 60 days. Any result I want to keep has to be saved as a total in time.

## The test says 0.9 s. What about a real phone?

Before publishing, Lighthouse measures every page. But that is one simulated phone. It says nothing about someone opening the CV on an older device with a weak signal.

So for people who agreed to statistics, I measure three of Google's metrics: when the main content appears (LCP), how quickly the page reacts to a click (INP) and whether the layout jumps (CLS). The measuring tool comes from my own domain and is downloaded only after consent. Everyone else downloads nothing.

Cloudflare has a ready-made script for this. I rejected it, because it would have added another recipient of the data.

> **What it costs me.** With little traffic, the results are only a rough guide, and they describe only people who agreed. Safari and Firefox send two of the three metrics.
