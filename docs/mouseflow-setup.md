# Mouseflow setup

Session recordings and heatmaps (ADR-0001, ADR-0006). The site loads Mouseflow
only after consent to the _Session recordings and heatmaps_ category; consent
to Statistics alone never loads it (`tests/consent.spec.ts`).

## 1. Account in the EU

1. Sign up at mouseflow.com on the **Free** plan (500 sessions a month, one
   website, one month of data history).
2. Sign up from the EU: the account's region decides where recordings are
   stored, and EU accounts are stored in the EU. It cannot be moved later.
3. Accept the **data processing agreement** (DPA) in the account settings, so
   Mouseflow acts as a processor (Article 28 GDPR). Keep a PDF copy outside the
   repository.

## 2. Website and privacy settings

Add the website `datawithnela.com`, then in its settings:

- **Privacy:** keep keystroke masking on (default). Nothing to set for IP
  addresses or the data region (see below). The consent ID and the time
  of the decision are excluded in the site's code with the class `mf-excluded`
  ([Mouseflow's documentation](https://help.mouseflow.com/en/articles/4368378-excluding-masking-and-replacing-content-via-code),
  checked 2027-01-01), so the rule is versioned and tested. Give the same class
  to any new element that shows data about the visitor.
- **Recording rate:** 100 % is fine at this traffic; the Free plan stops at 500
  sessions a month.
- **Do not** paste Mouseflow's tracking code anywhere and do not install it via
  GTM. The site's own consent code loads it (`src/lib/mouseflow.ts`).

Mouseflow support confirmed in a support chat on 2026-12-20 that this
account, created from the EU, is hosted only in the EU data centre (isolated
from the US one), and that Mouseflow does not collect or store IP addresses
and cannot be set to do so. Sign-up offers no region choice; the region
follows where the account was created.

## 3. Project ID

Copy the website ID (a UUID, part of the tracking code URL
`cdn.mouseflow.com/projects/<ID>.js`) into `mouseflowProjectId` in
`src/data/tags.ts`. `scripts/check-release-config.ts` stops a deployment while
the placeholder is still there.

## 4. Check after deployment

1. Accept only Statistics: the browser's Network tab shows no request to
   `mouseflow.com`.
2. Accept recordings: `cdn.mouseflow.com/projects/<ID>.js` loads and the
   recording appears in Mouseflow within a few minutes.
3. Compare the hosts and cookies in the Network and Application tabs with
   `src/data/vendors.ts` (`cdn.mouseflow.com`, `o2.mouseflow.com`; cookies
   `mf_<ID>` and `mf_user`). Mouseflow can use other recording hosts; if the
   production privacy scan reports one, add it to `domains` there.
4. In a new recording, open the privacy settings and the consent card in the
   Lab: the consent ID and the time of the decision must not be readable.
   Exclusion applies only to recordings made after the change.
5. Withdraw consent in the footer: the `mf_` cookies disappear and the next
   page loads nothing from Mouseflow.
