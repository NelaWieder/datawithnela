---
id: '0016'
title: 'The Lab as a start page and four topics'
summary: 'The Lab put five different things on one page, and it was hard to see the point of it. Now it has a start page and four topics, and each topic opens with a table that shows the point at a glance, followed by the stories of its decisions and what they cost.'
status: accepted
date: 2026-12-27
---

# ADR-0016: The Lab as a start page and four topics

## Context

The first plan allowed three pages per language, to keep the project from
growing. The Lab was therefore a single page, and every new thing was added at
its end: the consent case study, the decisions, the measurement plan, the UX
audit and the account of working with AI. On a phone it took 16 screens and had
24 collapsed panels. The introduction went straight to the tools, so it was not
clear what the Lab was. The decisions stood apart from the topics they were
about.

## Decision

- `/lab` is a start page: the title, one sentence and the list of stories of each
  of the four topics.
- Each topic opens with one table that shows its point, followed by a few longer
  stories: what I chose, what I rejected and what it costs me. They live in
  `docs/lab/{pl,en}/<topic>-story.md`. The full account is below, in panels.
- Each topic has its own page: consent and privacy, measurement and data, UX and
  research, working with AI. The topic menu is shown on all of them.
- Decisions (ADRs) are shown with their topic, named by the `topic` field of the
  record. Purely technical records stay in the repository.
- New content joins one of the four topics. A new topic needs a new ADR, as a new
  page did before.

## Alternatives considered

- **One page with a list of topics.** The smallest change, but the page would be
  even longer: almost 20 screens on a phone.
- **Cards with a question and a description of the contents.** The first version of
  this split. It was orderly, but it said what was inside instead of showing
  anything concrete, so I rejected it before publishing (31 December 2026).
- **Short “Problem, What I did, Result” cards.** The second version. They had
  figures, but without context they were flat and superficial. I rejected them
  after seeing them on a phone (1 January 2027).
- **Topics in the main menu, next to the CV.** The shortest way to a topic, but
  the CV would be one of five items, and on a phone the menu would have to hide
  behind a button.

## Consequences and trade-offs

- Reading the whole Lab means moving between pages. Each topic ends with a link
  to the next one.
- The site has 14 addresses instead of 6. One file holds the list, and the menus,
  the sitemap, the first-party statistics and the tests all use it.
- The topic pages are long. The table at the top is for someone with one minute.
- The stories retell some facts from the decisions and the full accounts, so a
  changed fact has to be corrected in both places.
- The statistics will show which topic people open. Before, all of them were a
  single page view.
- The change was made before the site was opened to search engines, so no indexed
  address stopped working.

## How we verify it

- `tests/lab-pages.spec.ts`: the start page leads through every topic and back,
  both menus show where the visitor is, and the topic menu fits a 320 px screen.
- The privacy, accessibility and SEO tests and the Lighthouse budget cover every
  address on the list, so a new page cannot be left out.
- Whether the split makes sense to other people is something only research with
  users will show.
