# Release checklist

The order of steps for the first deployment and for every release that
changes what the site processes. Each step links to the page with the
details. Deployment stays off until the last step of part 1.

## 1. Before turning deployment on

1. **D1 database** created in the EU jurisdiction and its ID in
   `wrangler.jsonc` ([operations](operations.md#consent-log-d1)).
   `node scripts/check-release-config.ts` passes.
2. **API token** with _Workers Scripts: Edit_, _D1: Edit_ and, for the zone
   `datawithnela.com`, _Workers Routes: Edit_ (the first deployment connects the
   domain), saved with the account ID as the repository secrets `CLOUDFLARE_API_TOKEN` and
   `CLOUDFLARE_ACCOUNT_ID`.
3. **Rate limiting rule** for `/api/*`
   ([operations](operations.md#rate-limiting-for-api)).
4. **No injected scripts in Cloudflare:** Email Address Obfuscation, Rocket
   Loader and automatic Web Analytics are off for the zone. Each would add
   code or a request that the privacy policy does not list. Web Analytics is on
   by default: **Web Analytics › Manage site › Disable** (add the site first if
   it is not listed). The smoke test fails when a page carries a script the site
   does not contain. `Cache-Control: no-transform` would block such scripts too,
   but it also turns off compression and makes pages about four times larger.
   Turn off **Network Error Logging** too: it makes browsers report failed
   connections to `b.nel.cloudflare.com`, which the policy does not list. After
   the change, responses carry no `nel` or `report-to` header.
   Also turn on **SSL/TLS › Edge Certificates › Always Use HTTPS**.
5. **Mouseflow** account in the EU, data processing agreement accepted and the
   website ID in `src/data/tags.ts` ([Mouseflow setup](mouseflow-setup.md)).
6. **Policy date:** the newest entry in `policyHistory`
   (`src/data/consent-config.ts`) has the release date as `effective`. Then
   `npm run policy:fingerprint`, and `npm run banner:archive` if the banner
   text changed ([privacy policy](privacy-policy.md#before-each-release)).
7. **Manual test** in the pull request preview ([previews](previews.md)) or
   the Codespace preview
   ([operations](operations.md#preview-in-a-github-codespace)): both
   languages, phone and desktop width, banner choices, the privacy settings
   link in the footer, theme switch, keyboard only.
8. **Pull requests merged** to `main` with CI green.
9. **Repository variable** `DEPLOY_ENABLED` set to `true`. From then on
   every push to `main` runs the deploy job: release config check, D1
   migrations, deploy, smoke test. To deploy the current `main` without a new
   change, open its latest CI run and choose **Re-run all jobs**.

The first deployment is hidden from search results
([indexing](operations.md#search-engine-indexing)). Part 3 opens it.

## 2. Right after the deployment

1. **Smoke test** in the deploy job is green (`scripts/smoke-test.ts`): the
   language redirect, every page, both PDFs, `/api` and two security
   headers, and `noindex` on every page and PDF while indexing is off. If it is red,
   roll back first and investigate later
   ([rolling back](operations.md#rolling-back-a-release)).
2. **Headers:** the response for `/pl/` carries every header from
   `public/_headers` (browser developer tools, _Network_ tab, or
   securityheaders.com). The smoke test checks only two of them.
3. **Storage and domain scan on production.** It never gives consent, so it
   sends nothing to analytics:

   ```sh
   SITE_URL=https://datawithnela.com npx playwright test tests/privacy.spec.ts
   ```

   It also opens every panel, scrolls every page to the end and looks for
   embedded content from other companies (ADR-0017). In PowerShell, set the
   address first: `$env:SITE_URL = 'https://datawithnela.com'`, and remove it
   afterwards: `Remove-Item Env:SITE_URL`.

   A failure here, and not in CI, means Cloudflare added something (for
   example a `__cf_bm` cookie from bot protection). Document it in
   `src/data/vendors.ts` or switch the feature off.

4. **Proof of consent:** make one choice on the banner, then check that the
   record arrived:

   ```sh
   npx wrangler d1 execute datawithnela --remote \
     --command "SELECT method, action, received_at FROM consent_log ORDER BY received_at DESC LIMIT 1"
   ```

5. **GTM Preview and GA4 DebugView**, then publish the container
   ([GTM setup](gtm-setup.md#4-check-before-publishing-the-container)).
   **Mouseflow:** the checks in
   [Mouseflow setup](mouseflow-setup.md#4-check-after-deployment).
   **BigQuery export:** only once the policy that describes it is live
   ([BigQuery setup](bigquery-setup.md)).
6. **AI crawlers:** Cloudflare settings match `robots.txt`
   ([operations](operations.md#ai-crawler-access-adr-0010)).
7. **Lighthouse** on `/pl/` and `/en/`: 95 or more in every category (R1
   Definition of Done). While indexing is off, SEO scores lower because of
   `noindex`; that must be its only failed audit.

## 3. Opening the site to search engines

When Nela decides the site is ready:

1. **Turn indexing on** and deploy
   ([one change](operations.md#search-engine-indexing)). The smoke test is green.
2. **Search Console:** the domain property is verified by a DNS TXT record
   (done on 2026-12-19). Submit `sitemap-index.xml` under _Sitemaps_, use
   _URL inspection › Request indexing_ for `/pl/` and `/en/`, and check _Pages_
   for indexing errors a few days later.
3. **Bing Webmaster Tools:** the site is added, imported from Search Console
   (done on 2026-12-19). Submit `sitemap-index.xml`. Bing also feeds Copilot
   and DuckDuckGo.
4. **Lighthouse** on `/pl/` and `/en/`: SEO is back at 100.

## 4. Outside the site

- Gmail retention script: switch `DELETION_ENABLED` on after the preview
  run shows only messages to `contact@`
  ([Gmail retention](../ops/gmail-retention/README.md)).
