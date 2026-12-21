# Pull request previews

Every pull request from this repository gets its own copy of the site on
`workers.dev` ([ADR-0011](adr/en/0011-pull-request-previews.md)). The CI job
_Preview on Cloudflare_ posts the address as a comment and as the _preview_
environment link on the pull request. Previews use a separate test database
and never load GTM or Mouseflow.

## One-time setup

1. **Test database** in the EU jurisdiction, from the repository folder:

   ```sh
   npx wrangler login
   npx wrangler d1 create datawithnela-preview --jurisdiction eu
   ```

   Put the printed `database_id` in both `wrangler.jsonc` (the `previews`
   block) and `wrangler.preview-db.jsonc`, in a pull request.
   `node scripts/check-preview-config.ts` passes once both match.

2. **API token:** the same repository secrets as deployment,
   `CLOUDFLARE_API_TOKEN` (_Workers Scripts: Edit_, _D1: Edit_) and
   `CLOUDFLARE_ACCOUNT_ID` ([release checklist](release-checklist.md)).

3. **Repository variable** `PREVIEWS_ENABLED` set to `true` (_Settings_,
   _Secrets and variables_, _Actions_, _Variables_). Until then the preview
   jobs are skipped, not failed.

The first preview applies the D1 migrations to the test database.

## Day to day

- Open the address from the pull request comment on a phone and a computer.
  It always shows the latest commit of the pull request.
- Consent choices work and are stored in the test database. Statistics and
  recordings never start, even after "Accept all".
- Closing or merging the pull request deletes its preview. Test data older
  than 30 days is removed at the same time (`ops/preview-db-cleanup.sql`).

## Checking a preview in every browser

Open the address in Chrome and in Safari, on a phone and on a computer. If a
page shows plain text without styles in one browser only, open the stylesheet
itself (`/_astro/<name>.css`, from the page source in a browser where it
works) in the failing browser: a blank page, an error page or a download
instead of CSS shows where the request goes wrong. Content blockers and
private relays are worth turning off once to rule them out.

## What previews do not cover

- GA4 and Mouseflow: test those on production with GTM's preview mode
  ([GTM setup](gtm-setup.md)).
- The Consent Mode Advanced experiment (R4) needs its own staging setup.
- Pull requests from forks and Dependabot: they have no access to the secrets.
