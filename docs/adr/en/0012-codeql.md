---
id: '0012'
title: 'Automated security analysis of the code (CodeQL)'
summary: 'Every code change is automatically checked for common security flaws before it reaches the site. It is a second pair of eyes for code written with AI assistance, free for public repositories and running entirely on GitHub.'
status: accepted
date: 2026-12-20
featured: false
---

# ADR-0012: Automated security analysis of the code (CodeQL)

## Context

The code of this site is written with AI assistance, and Nela does not read
every line. Review rests on the pull request description, the preview and the
tests in CI. Tests check what someone anticipated (for example "no request to
Google before consent"); they do not look for flaws nobody thought of.

Research from 2025 and 2026 consistently finds that AI-generated code is more
likely to contain common security mistakes, such as input reaching an SQL
query unchecked. The Thoughtworks Technology Radar warned against complacency
with AI-generated code in three editions running and recommended building
static analysis into everyday work. After the supply chain attacks of 2025
(the compromised `tj-actions/changed-files` action, the Shai-Hulud worm in
npm), GitHub Actions workflows themselves have become a target.

The site has two places where outside data enters the code: `/api/consent`
and `/api/events` in the Worker (writes to D1), and the CI workflows, which
receive pull request titles and text.

## Decision

CodeQL, GitHub's static analysis engine, checks the repository on every pull
request, every push to `main` and once a week:

- **Languages:** `javascript-typescript` (the Worker, scripts and site code)
  and `actions` (the workflows in `.github/workflows/`).
- **Query suite:** `security-extended`, broader than the default, because the
  codebase is small and false positives are easy to review.
- **Configuration in the repository** (`.github/workflows/codeql.yml`), not
  the "default setup" switched on in settings. The file is part of pull
  request review, and its actions are pinned to a commit SHA and updated by
  Dependabot, like the rest of CI.
- **Least privilege:** read access to the code and write access to the
  Security tab only. No secrets.
- **It does not block merging at first.** Results show on the pull request,
  and each alert needs a decision: fix it, or record why it is a false
  positive. After a few weeks without false positives it can become a
  required check in the `protect-main` ruleset.

## Alternatives considered

- **No static analysis, tests and review only.** Cheaper, but nobody looks for
  flaws the tests did not anticipate. With AI-written code that is a gap in
  the process.
- **CodeQL default setup** (one switch in the settings). Simpler, but the
  configuration lives outside the repository, against the docs-as-code rule:
  pull request review cannot see it.
- **Semgrep, SonarCloud, Snyk.** Good tools, but each needs an account with
  another vendor and sends the code outside GitHub. CodeQL runs where the code
  already is and is free for public repositories.
- **Security rules in ESLint.** A complement, not a replacement: ESLint looks
  at single files, while CodeQL follows data across files (for example from
  an HTTP request to a D1 query).

## Consequences and trade-offs

- Every pull request gets two more checks (a few minutes, in parallel with
  CI).
- CodeQL does not analyse scripts inside `.astro` files. The logic that
  handles data lives in `.ts` files (`src/lib/`, `worker/`), so the gap is
  small, but it exists.
- False positives need an answer (a fix or a justified dismissal in the
  Security tab). That cost is accepted.
- Static analysis does not replace the privacy tests or review: it does not
  know that GTM must not load before consent. It adds to them.
- Nothing changes on the site: CodeQL runs only on GitHub and adds no
  resource, cookie or vendor to `vendors.ts`.

## How we verify it

- Two checks on the pull request with this ADR, both green:
  `CodeQL (javascript-typescript)` and `CodeQL (actions)`.
- **Security › Code scanning** in the repository shows the results for `main`
  after the merge and every week.
- Every open alert gets a decision within a week: a fix in a pull request or a
  dismissal with a reason.
