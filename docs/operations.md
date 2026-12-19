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
   **Account › D1 › Edit** next to **Workers Scripts › Edit**. The deploy job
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
