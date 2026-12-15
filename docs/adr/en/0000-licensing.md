---
id: '0000'
title: 'Separate licences for code and personal content'
summary: 'Anyone may reuse the code of this site, but nobody may reuse my CV, my photographs or my writing as their own.'
status: accepted
date: 2026-12-13
featured: false
---

# ADR-0000: Separate licences for code and personal content

## Context

The repository is public, because the code, the tests and the commit history
are part of the portfolio. It contains two very different kinds of material:

1. **Source code** (components, consent logic, tests, build scripts). Its value
   for readers lies in being reusable and inspectable.
2. **Personal content** (CV texts, photographs, the banner, report screenshots,
   generated PDFs, ADR and Lab articles). It describes a real person, and
   copying it would let someone impersonate that person or pass off her work
   as their own.

A public repository without a licence is legally "all rights reserved" by
default, which blocks the useful reuse of code. A single permissive licence for
everything would, in turn, allow anyone to republish the CV and photographs.

## Decision

- Code is released under the **MIT License** (`LICENSE`).
- Personal content is **© Nela Wieder, all rights reserved**. Short quotations
  with attribution are allowed.
- The scope is stated in three places that a reader is likely to check: the
  `LICENSE` file, the "Licensing" section of `README.md`, and this ADR.

## Alternatives considered

- **No licence.** Simplest, but it makes the code legally unusable and looks
  like an oversight in a portfolio repository.
- **MIT for everything.** Would explicitly permit reuse of the photograph and
  the CV.
- **Creative Commons (CC BY 4.0 or CC BY-NC-ND 4.0) for content.** Reasonable
  for articles, but even the most restrictive variant allows verbatim
  redistribution of a CV and a portrait. This can be revisited for future
  articles only.
- **Private repository.** Removes the risk entirely, but also removes the
  evidence of how the site was built.

## Consequences and trade-offs

- GitHub detects and displays "MIT" for the repository, so the content
  exception must stay clearly visible in the README.
- Mixed licensing requires discipline about where files live: personal content
  stays in dedicated content and asset folders.
- "All rights reserved" does not technically prevent copying from a public
  site; it makes the author's position clear and enforceable.

## How we verify it

- Repository review before every release checks that new personal content is
  added only to content and asset folders.
- The `LICENSE` file and README section are part of the first pull request and
  are reviewed together with this record.
