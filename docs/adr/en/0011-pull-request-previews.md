---
id: '0011'
title: 'A preview of every change before merging, kept apart from production'
summary: 'Every pull request gets its own test address, so a change can be checked on a real phone before it reaches the site. Previews use a separate test database and never load Google Analytics or Mouseflow, so testing never mixes with visitor data.'
status: accepted
date: 2026-12-20
featured: false
---

# ADR-0011: A preview of every change before merging, kept apart from production

## Context

Until now a change could only be seen locally (`wrangler dev`) or in a
Codespace. That is not enough to check it on a real phone, with a screen
reader, or to show it to someone for feedback. A merge to `main` goes straight
to production, so there was no step in between.

Since September 2026 Cloudflare Workers offers Worker Previews (open beta):
separate deployments for branches and pull requests under the same Worker,
with their own variables and bindings. Addresses on `workers.dev` send
`X-Robots-Tag: noindex`. The Free plan allows 100 previews per Worker.

## Decision

- Every pull request from this repository gets a preview named `pr-<number>`
  at `pr-<number>-datawithnela.<account subdomain>.workers.dev`. The CI job
  "Preview on Cloudflare" uploads the same files that passed the checks and
  posts the address as a pull request comment.
- Previews use a **separate D1 database**, `datawithnela-preview`, in the EU
  jurisdiction. Test clicks never become proof of consent.
- On `*.workers.dev` hosts the site **never loads GTM or Mouseflow**
  (`src/lib/environment.ts`), not even after consent. The production GA4
  property and Mouseflow project only see real visitors.
- `/api/consent` accepts records only from the preview's own address
  (`ALLOWED_ORIGINS`, set by CI), just as production accepts only
  `datawithnela.com`.
- When a pull request closes, its preview is deleted and test data older than
  30 days leaves the preview database.
- Preview settings live in the repository (`wrangler.jsonc`, the `previews`
  block); CI ignores settings made in the Cloudflare dashboard.
- The `PREVIEWS_ENABLED` repository variable turns previews on, as
  `DEPLOY_ENABLED` does for deployments.

## Alternatives considered

- **One permanent staging Worker:** two open changes overwrite each other, and
  staging has to be updated by hand.
- **Version URLs** (`wrangler versions upload`): they use the production
  database, so a test would be stored as proof of consent.
- **Local testing only:** it never checks a real phone or Cloudflare's network.
- **Cloudflare Access in front of previews:** the content is public in the
  repository anyway, and `noindex` keeps search engines out. Worth revisiting
  if a preview ever holds something private.

## Consequences and trade-offs

- Previews measure nothing in GA4 or Mouseflow, so those tools are tested on
  production with GTM's preview mode (docs/gtm-setup.md). The Consent Mode
  Advanced experiment stays in R4 as a separate staging setup.
- Turning on `preview_urls` also exposes production version URLs on
  `workers.dev`. They cannot store consent (different origin), never load GTM
  or Mouseflow, and send `noindex`.
- Worker Previews are in open beta, so Wrangler's output may change. CI checks
  that the address Cloudflare reports matches the expected one and stops with
  a clear error if not.
- Pull requests from forks and Dependabot get no preview, because they have no
  access to the Cloudflare secrets.

## How we verify it

- Unit test `tests/environment.test.ts`: `workers.dev` hosts count as
  previews; production and localhost do not.
- `scripts/check-preview-config.ts` stops a preview until the test database
  exists, or when the two config files point at different databases.
- After the first preview: the privacy scanner against the preview address
  (`SITE_URL=<address> npm run test:e2e -- tests/privacy.spec.ts`), and by hand
  in DevTools: after "Accept all", zero requests to Google and Mouseflow.
