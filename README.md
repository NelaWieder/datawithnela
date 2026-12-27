# datawithnela.com

**Data you can trust.** Source code of the bilingual (Polish / English) CV site of
Nela Wieder and of its public **Privacy & Analytics Lab**: a working, verifiable
example of privacy-first measurement, designed and documented end to end.

> Status: in development. The site is not live yet.

## What this repository shows

- **A CV that cannot go stale.** All CV content lives in typed data files with
  Polish and English side by side. The build fails when a translation is
  missing, and the PDF versions are laid out as documents of their own from the
  same files.
- **Documentation that cannot lie.** The privacy policy, the storage table, the
  consent banner and the Lab pages are rendered from the same configuration
  files that drive the site. Automated tests fail when the site sets a cookie
  or sends an event that is not documented.
- **Decisions, not just tools.** Every architectural choice is recorded as an
  Architecture Decision Record (ADR) with the alternatives and trade-offs.

## Architecture

```mermaid
flowchart LR
  visitor([Visitor]) -->|page| worker
  agent([AI agent]) -->|page| worker
  subgraph cf [Cloudflare]
    worker[Worker] -->|static HTML| assets[(Static assets)]
    worker -->|"bots only: day, agent, path"| d1[(D1, EU jurisdiction)]
    worker -->|"/api/consent: proof of consent"| d1
    worker -->|"/api/events: daily counts, after consent"| d1
  end
  visitor -. "only after consent to Statistics" .-> gtm[GTM] --> ga4[GA4]
```

Every page is a static file. The Worker redirects `/` by browser language,
stores proof of consent without IP address or user agent (ADR-0003), and
counts AI agent visits without recording people (ADR-0007). After consent to
Statistics it also keeps daily event counts to compare with GA4 (ADR-0009).
Google Tag Manager is not requested at all before consent (ADR-0002).

## Stack

| Layer                 | Choice                                                                                    |
| :-------------------- | :---------------------------------------------------------------------------------------- |
| Site                  | Astro (fully static), Tailwind CSS                                                        |
| Hosting and API       | Cloudflare Workers with Static Assets, Cloudflare D1                                      |
| Tests and PDF         | Playwright (TypeScript), GitHub Actions                                                   |
| Measurement           | Custom consent banner, Google Consent Mode v2 (Basic), GTM, GA4, first-party daily counts |
| Behavioural analytics | Mouseflow session recordings behind their own consent (ADR-0001, ADR-0006)                |
| Planned               | Analysis in BigQuery (ADR-0014), then server-side GTM                                     |

The full rationale is in [`docs/adr`](docs/adr).

## Local development

Requirements: Node.js 24 (see `.nvmrc`) and npm.

```sh
npm ci            # install the exact versions from package-lock.json
npm run dev       # start the development server at http://localhost:4321/en/
npm run verify    # formatting, lint, type-check, unit tests and build
npm run pdf       # after a build: print the CV PDFs to dist/cv/ (max. two pages each)
```

## Deployment

Every push to `main` runs CI. When the `DEPLOY_ENABLED` repository variable is `true`,
a second job publishes the exact files CI built, PDFs included, to Cloudflare Workers
with `wrangler deploy`, after applying new D1 migrations. It needs two repository secrets:
`CLOUDFLARE_API_TOKEN` (a token limited to editing Workers, D1 and the domain's Worker routes)
and `CLOUDFLARE_ACCOUNT_ID`. The first release is hidden from search results
([how to turn indexing on](docs/operations.md#search-engine-indexing)).
Settings that live in Cloudflare rather than in code, such as the D1 database and the rate
limiting rule, are described in [`docs/operations.md`](docs/operations.md), and the GTM and
GA4 configuration in [`docs/gtm-setup.md`](docs/gtm-setup.md), Mouseflow in
[`docs/mouseflow-setup.md`](docs/mouseflow-setup.md). The order of all steps for a
release is in [`docs/release-checklist.md`](docs/release-checklist.md).

## Licensing

- **Code** is released under the [MIT License](LICENSE).
- **Personal content is not.** CV texts, photographs, the banner, report
  screenshots, generated PDF files and the text of ADRs and Lab articles are
  © 2026 Nela Wieder, all rights reserved. Short quotations with attribution
  are welcome.

See [ADR-0000](docs/adr/en/0000-licensing.md) for why the two are separated.

## Working with AI

This project is built together with Claude (Anthropic) as a coding assistant.
Every commit written with its help carries a `Co-Authored-By: Claude` trailer.
All architectural decisions, reviews and merges are made by the author.
