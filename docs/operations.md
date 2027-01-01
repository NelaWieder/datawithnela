# Operations: what lives outside the repository

Some parts of the site are settings in Cloudflare, not code. This page lists
them, with the steps to set them up and how to check them. The deploy job runs
`scripts/check-release-config.ts` first and stops while an ID from these steps
is still a placeholder.

## Consent log (D1)

The Worker stores one proof-of-consent record per decision in Cloudflare D1
(ADR-0003). The table is defined in `migrations/`.

1. Create the database once, restricted to the EU jurisdiction, so the
   records are stored and processed only in the EU. The jurisdiction cannot be
   changed after creation.

   ```sh
   npx wrangler login
   npx wrangler d1 create datawithnela --jurisdiction eu
   ```

   In the dashboard: **Storage & databases › D1 › Create**, name
   `datawithnela`, **Data location › Specify jurisdiction › European Union**.

2. Copy the printed `database_id` into `wrangler.jsonc` (`d1_databases[0]`) in a
   pull request. The ID is not a secret: it is useless without an API token.
3. Give the GitHub Actions API token (`CLOUDFLARE_API_TOKEN`) the permission
   **Account › D1 › Edit** next to **Workers Scripts › Edit**, and for the domain
   **Zone › Workers Routes › Edit** on `datawithnela.com`: the first deployment
   connects the domain to the Worker. The deploy job
   applies new migrations with `wrangler d1 migrations apply --remote` before it
   deploys the Worker.

Check after the first deployment:

```sh
npx wrangler d1 execute datawithnela --remote \
  --command "SELECT action, statistics, count(*) FROM consent_log GROUP BY 1, 2"
```

Retention is enforced by the Worker's daily cron trigger (03:17 UTC), which
deletes rows older than 3 years (the limitation period for claims; see
ADR-0003). **Workers & Pages › datawithnela › Settings ›
Trigger events** shows the schedule; the Worker's logs show each run.

On the Free plan D1 accepts 100,000 writes a day; after that writes fail until
00:00 UTC. The banner does not depend on the API (fail-open), and the browser
retries a failed record once on the next page view.

## AI agent log (D1)

Daily request counts from known AI agents, per page (ADR-0007), in the
`agent_visits` table of the same database. Nothing to set up: the deploy job
applies the migration. The Worker deletes counts older than 25 months in the
same daily cron run as the consent log.

Which pages AI agents read, last 30 days:

```sh
npx wrangler d1 execute datawithnela --remote --command \
  "SELECT agent, path, sum(hits) AS hits FROM agent_visits
   WHERE day >= date('now', '-30 days') GROUP BY 1, 2 ORDER BY 3 DESC"
```

For verified bot traffic, compare with **AI Crawl Control** in the Cloudflare
dashboard. If the Worker request limit of the Free plan (100,000 a day) ever
comes close, set `run_worker_first` back to `["/", "/api/*"]`: pages are then
served without the Worker and the log stops.

## First-party statistics (D1)

Daily counts of page views and tracking-plan events, sent only with consent to
Statistics (ADR-0009), in the `site_events` table. Nothing to set up: the
deploy job applies the migration. The cron job deletes counts older than
25 months.

Both counters, this one and the AI agent log, take at most 10,000 counted hits
a day each from a daily write budget (`write_budget` table), so consent records
always have room in D1's daily writes. Days on which a budget ran out:

```sh
npx wrangler d1 execute datawithnela --remote --command \
  "SELECT day, scope, writes FROM write_budget WHERE writes >= 10000"
```

Page views per page, last 30 days, to compare with the GA4 Pages report:

```sh
npx wrangler d1 execute datawithnela --remote --command \
  "SELECT path, sum(hits) AS views FROM site_events
   WHERE event = 'page_view' AND day >= date('now', '-30 days')
   GROUP BY 1 ORDER BY 2 DESC"
```

## Search engine indexing

The site starts hidden from search results. `public/_headers` sends
`X-Robots-Tag: noindex` with every page, PDF and image, so anyone with the
address can open the site, but search engines are asked not to list it. A
header rather than a `<meta>` tag, because a PDF has no place for a tag.

- `robots.txt` must keep allowing crawlers: a crawler that is blocked never
  sees the header, and the bare address could still be listed.
- The sitemap stays published. Do not submit it to Search Console or Bing
  before indexing is on; it would only be reported as "marked noindex".
- `noindex` is about search results. AI training crawlers may still read the
  site (ADR-0010).
- Lighthouse in CI runs on `astro preview`, which does not apply `_headers`, so
  the SEO budget stays at 100 and keeps checking the pages themselves. The same
  test on the live domain scores lower until indexing is on, because of this one
  header.

**To turn indexing on**, in one pull request: delete the `X-Robots-Tag` line and
the two comment lines above it in `public/_headers`. After the deployment, the
smoke test confirms the header is gone from every page and PDF. Then do part 3
of the [release checklist](release-checklist.md#3-opening-the-site-to-search-engines).

Check at any time (`noindex` in the output means hidden):

```sh
curl -sI https://datawithnela.com/pl/ | grep -i x-robots-tag
```

## AI crawler access (ADR-0010)

`robots.txt` welcomes every AI crawler, training ones included. Cloudflare can
override that at the edge, so check once after the domain goes live and after
any change to bot settings:

- **AI Crawl Control › Crawlers:** every AI crawler shows the action _Allow_.
- **Security › Settings › AI Crawler and Agent access policies:** the Search,
  Agent and Training categories are set to _Allow_.
- **Managed robots.txt** stays off, so Cloudflare does not prepend its own
  `Disallow` rules: `curl https://datawithnela.com/robots.txt` must match
  `public/robots.txt`.

How often AI crawlers read `/llms.txt` compared with the pages:

```sh
npx wrangler d1 execute datawithnela --remote --command \
  "SELECT agent, sum(hits) AS hits FROM agent_visits
   WHERE path = '/llms.txt' GROUP BY 1 ORDER BY 2 DESC"
```

## Rate limiting for `/api/*`

The Free plan allows one rate limiting rule, counted per IP address over
10 seconds. In **Security › WAF › Rate limiting rules**, create:

- **Name:** `API`
- **If incoming requests match:** URI Path starts with `/api/` (if the editor
  offers no such operator on Free, use "is in" with `/api/consent` and
  `/api/events`)
- **Characteristics:** IP (the only option on Free)
- **When rate exceeds:** 10 requests per 10 seconds
- **Then:** Block, for 10 seconds

A visitor sends one consent record per decision and a few events per page, so
ten requests in ten seconds is already unusual. Cloudflare counts per IP at its edge; the Worker itself never reads or
stores the IP address.

Check: send six quick requests from a terminal, the sixth gets HTTP 429.

## Preview in a GitHub Codespace

A private preview of the whole site, Worker and consent API included, without
a local setup or a terminal. On GitHub: **Code › Codespaces › Create codespace
on main** (or on a pull request's branch). `.devcontainer/devcontainer.json`
installs dependencies, then `npm run preview:codespace` builds the site,
applies the D1 migrations to a local database and starts `wrangler dev`. The
browser opens the forwarded port 8787 when it is ready.

- The forwarded address is private by default: only the signed-in owner can
  open it.
- Consent records stay in the Codespace (`.wrangler/state/`), never in the
  production D1.
- The CV PDFs are not built here; download them from the `site` artifact of
  the latest CI run.
- GitHub Free includes 120 core hours a month; a 2-core Codespace uses 2 per
  hour. Stop it after testing (**Codespaces › Stop codespace**); it also
  stops after 30 minutes without activity.

## Local development of the Worker

```sh
npm run build
npx wrangler d1 migrations apply datawithnela --local
echo 'ALLOWED_ORIGINS=http://localhost:8787' > .dev.vars
npx wrangler dev --local --local-upstream localhost:8787
```

`--local-upstream` matters: without it `wrangler dev` rewrites the `Origin`
header to the production host from `routes`, and the Origin check rejects every
local request. `.dev.vars` is ignored by Git.

Records written locally stay in `.wrangler/state/`:

```sh
npx wrangler d1 execute datawithnela --local --command "SELECT * FROM consent_log"
```

## Database migrations: add first, remove later

A rollback (next section) brings back older code but never an older
database. Every migration in `migrations/` therefore only adds: a new table, a
new column with a default, a new index. The code of the previous release keeps
working on the new schema, so going back one version is always safe.

Removing or renaming something takes two releases (the _expand and contract_
pattern):

1. **Expand:** add the new table or column and change the code to use it.
2. **Contract:** once that release has run without problems, a later migration
   removes what no code reads any more.

`tests/migrations.test.ts` fails on `DROP`, `RENAME` and other destructive
statements. A contract step passes only with a `-- contract:` comment in the
migration that names the release which stopped using the removed part.

## Monitoring the live site

`.github/workflows/live-check.yml` watches the site between deployments:

| Check        | Asked for        | What it does                                                                                                                     |
| :----------- | :--------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| Availability | Every 15 minutes | `scripts/smoke-test.ts`: pages, PDFs, redirects, API, security headers, foreign scripts                                          |
| Speed        | 3 times a day    | `scripts/live-speed.ts`: Lighthouse on a phone profile; fails below 90 points or above 2.5 s LCP in the best of up to three runs |

Neither gives consent or writes to D1, so the checks do not appear in GA4,
Mouseflow or the consent log.

**GitHub skips most of these runs.** Schedules start only when it has room, and
a skipped run leaves no trace: the first, hourly schedule ran once in 12 hours.
An outage can therefore go unnoticed for many hours. **Actions › Live site check**
shows when the last check ran; run it by hand when it matters, for example
before sending the address to a recruiter.

**The alert** is a GitHub issue assigned to the repository owner, with the
failed checks in its text. It is opened once, and it closes itself when the
check passes again. The repository is public, so the issue is too.

**When an alert arrives:**

1. Open the site. If it works, run the check again: **Actions › Live site
   check › Run workflow**. A passing run closes the issue.
2. _Availability:_ if it started after a deployment, [roll back](#rolling-back-a-release).
   If not, look at [Cloudflare's status](https://www.cloudflarestatus.com/) and
   at recent changes in the Cloudflare dashboard.
3. _Speed:_ measure `/pl/` in [PageSpeed Insights](https://pagespeed.web.dev/).
   If it is slow there too, compare the last deployments and look for a script
   or a large image that was added.

**To test the alert**, run the workflow by hand with `https://example.com` as
the address: two issues open. Run it again with the default address and they
close.

A green run means only that the check itself worked; the site's problems are
reported by the issue. A **red** run means the monitor is broken. GitHub turns
scheduled workflows off after 60 days without activity in a public repository;
**Actions › Live site check › Enable workflow** turns this one on again.

## Rolling back a release

Use this when a deployment broke the site (the smoke test in the deploy job
failed, or a visitor reports a broken page) and a fix will take longer than a
few minutes.

**1. Bring the previous version back (about a minute).** In the dashboard:
**Workers & Pages › datawithnela › Deployments**, the menu (three dots) next to
the last working version, **Rollback**. Or in a terminal:

```sh
npx wrangler deployments list        # find the last working version
npx wrangler rollback <version-id> --message "Why we roll back"
```

Cloudflare keeps the 100 most recent versions (versions older than 30 days may
be deleted). A version contains both the Worker and the static pages, so the
pages, PDFs and `/api` all go back together. A visitor who loaded a page just
before the rollback may miss a newer script on that one page; a refresh fixes
it.

**2. Check it worked.**

```sh
SITE_URL=https://datawithnela.com node scripts/smoke-test.ts
```

**3. Undo the change on `main` too.** The next push to `main` deploys again
and would bring the broken version back. On GitHub, open the merged pull
request and use **Revert**: it opens a new pull request that removes the
change, with CI as usual. Merge it, then fix the problem in a separate pull
request.

**The very first deployment has nothing to go back to.** Take the site offline
instead: **Workers & Pages › datawithnela › Settings › Domains & Routes**, remove
`datawithnela.com`. The database and e-mail stay untouched, and the next
deployment connects the domain again. Setting `DEPLOY_ENABLED` to `false` only
stops new deployments; it does not take the site down.

**What a rollback does not undo:**

- **D1 data and schema.** Thanks to the additive migrations above, the older
  code runs on the newer schema. Data written in the meantime stays, which is
  what we want for consent records.
- **Repository variables and secrets, Cloudflare settings** (WAF rule, AI
  Crawl Control). Undo those by hand if they were part of the change.

**Only if data itself was damaged** (for example a faulty migration): D1 Time
Travel restores the whole database to any minute of the last 7 days on the
Free plan. It overwrites everything written since then, consent records
included, so it is the last resort. The command prints a bookmark that undoes
the restore.

```sh
npx wrangler d1 time-travel info datawithnela --timestamp "2026-12-20T10:00:00Z"
npx wrangler d1 time-travel restore datawithnela --timestamp "2026-12-20T10:00:00Z"
```

Record every rollback in the pull request that reverts the change: what broke,
when, and how it was noticed.
