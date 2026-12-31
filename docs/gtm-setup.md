# Google Tag Manager and GA4 setup

The site loads GTM only after consent to Statistics (ADR-0002). What GTM then
does is configured in the GTM and GA4 interfaces, and has to match the
measurement plan in `src/data/tracking-plan.ts`. Anything added in GTM must match the privacy policy: a new tag,
vendor or cookie first goes into `src/data/` (see
[privacy-policy.md](privacy-policy.md)).

## 1. GA4 property

In [Google Analytics](https://analytics.google.com/), **Admin**, for the
property with the web data stream `https://datawithnela.com`:

| Setting                                                                | Value                       | Why                                                                                                        |
| :--------------------------------------------------------------------- | :-------------------------- | :--------------------------------------------------------------------------------------------------------- |
| Account details › Data Processing Terms                                | accepted (automatic in EEA) | Google acts as a processor (vendors.ts)                                                                    |
| Account details › Data sharing settings                                | all switched off            | Data is used only for this site's reports                                                                  |
| Data collection and modification › Data collection › Google signals    | off                         | No link to signed-in Google accounts                                                                       |
| … › Granular location and device data collection                       | off for all regions         | No city, user agent, device model or screen resolution                                                     |
| … › User-provided data collection                                      | off                         | The site never sends contact details to Google                                                             |
| Data collection and modification › Data retention › Event data         | 2 months                    | The policy promises 2 months; standard reports are unchanged                                               |
| … › Reset user data on new activity                                    | off                         | Otherwise each visit extends the 2 months                                                                  |
| Data collection and modification › Data filters                        | Developer Traffic, Exclude  | Keeps GTM Preview visits out of reports; DebugView still shows them                                        |
| Product links                                                          | BigQuery only               | No Google Ads or other links. Settings: [bigquery-setup.md](bigquery-setup.md)                             |
| Data stream › Enhanced measurement: page views, scrolls, clicks, files | on                          | Collected without extra tags                                                                               |
| … › Page views › _Page changes based on browser history events_        | off                         | The site has no client-side navigation, so this could only add false views                                 |
| … › Site search, video engagement, form interactions                   | off                         | No search or video. The only form is the consent banner, and GA4 would report its switches as `form_start` |

**Custom definitions** (Admin › Data display). Dimensions, scope _Event_:
`content_type`, `content_id`, `preference_type`, `preference_value`,
`page_language`, `theme_mode`, `metric_name`, `metric_rating`. One metric, scope
_Event_, unit _Standard_: `metric_value`. Do not register `metric_id`: it is
different every time and would only fill reports with `(other)`.

## 2. GTM container

The container ID and the Measurement ID are in `src/data/tags.ts`. The site
gives GTM the consent state before the container loads: `analytics_storage:
granted` and every advertising signal `denied`.

The published container holds:

- **the GA4 destination** (`G-GG09Z8NY0X`) on _Initialization - All Pages_,
- **one GA4 event tag and trigger per event** of `src/data/tracking-plan.ts`,
  with a Data Layer Variable for each parameter. Every event also sends
  `page_language` and `theme_mode`, either in its own parameters or through the
  shared variable _Ustawienia zdarzenia_ (event settings),
- **container settings**: user-provided data off, and a rule that marks the
  owner's visits as internal traffic. No domain list: it is for measuring
  several domains together, and this site has one.

The site sets `cookie_expires` (395 days, the 13 months stated in the policy
instead of Google's default of two years), `allow_google_signals` and
`allow_ad_personalization_signals` (both `false`) before GTM loads
(`src/lib/gtm.ts`). In a test with the live container on 2026-12-22, Google
ignored a configuration sent after loading and kept the cookies for the
browser's maximum of 400 days.

A tag does not have to ask for `analytics_storage` itself, although imported
ones do. GTM loads only after consent, and after a withdrawal the site switches
GA4 off.

There is no tag for `consent_update`: it only tells GTM that consent changed,
and acceptance rates come from the consent log in D1.

### Adding an event

1. Add it to `src/data/tracking-plan.ts` and deploy the site.
2. `npm run gtm:event -- <event name>` writes an import file with its tag,
   trigger and variables.
3. **Admin › Import Container**: choose the file, the **existing** workspace and
   **Merge**. If a name conflicts, overwrite it: only the shared variables
   `page_language` and `theme_mode` can.
4. **View detailed changes**: nothing may be removed. Then confirm, check in
   Preview (section 4) and publish.

Never choose **Overwrite**. It also removes the GA4 destination and the
container settings. A plain Google tag in their place is not enough:
[container settings do not apply to it](https://support.google.com/tagmanager/answer/17326492),
so the internal traffic rule and the user-provided data switch would stop
working.

## 3. Test traffic

Automated tests never reach Google: Playwright replaces GTM with a stub, and
pull request previews do not load it (ADR-0011). Visits in GTM **Preview** carry
debug mode, so the _Developer Traffic_ filter leaves them out of reports. The
filter is permanent for the data it excludes and takes up to 36 hours to start.
For everyday visits, decline Statistics in your own browser. The internal
traffic rule only marks visits with `traffic_type=internal`; the _Internal
Traffic_ data filter in GA4 has to be **Active** to leave them out.

GTM Preview opens the site in a window that stays linked to Tag Assistant. A
`Cross-Origin-Opener-Policy` header cuts that link, so `public/_headers` does
not send one.

## 4. Check before publishing the container

1. **Preview** with `https://datawithnela.com/pl/`: before the banner decision
   Tag Assistant shows nothing, because GTM is not loaded at all.
2. After **Accept all**: the Consent tab shows `analytics_storage` granted and
   `ad_storage`, `ad_user_data`, `ad_personalization` denied. The GA4
   destination fires once.
3. Each event of the plan fires its own tag once. `web_vitals` appears after a
   click (LCP) and after switching to another browser tab (INP, CLS).
4. GA4 **DebugView** shows `page_view` once per page and the events with the
   parameters of the plan, and nothing else.
5. Browser developer tools, **Application › Cookies**: only `_ga` and
   `_ga_<ID>` from Google, expiring in about 13 months.
6. **Network**, filter `google`: every host is listed under `google-analytics`
   in `src/data/vendors.ts`. A host that is missing goes there first. Then clear
   the filter and tick _More filters › 3rd-party requests_: only the hosts of
   Google and Mouseflow from that file may appear. The container is outside the
   repository, so no test sees a tag added there. The `frame-src` and `media-src`
   headers stop an embedded video or map, but not a script or a pixel (ADR-0017).
7. **Privacy settings** in the footer, switch Statistics off, save: both
   cookies disappear and the next page does not request `gtm.js`. One last
   `collect` request about 5 seconds later is expected: GA4 sends events in
   batches, and this one holds an event from before the withdrawal (`scroll` or
   `web_vitals`). An event from anything done after saving is an error.

Publish the version with a short description, for example
`Add language and theme to all events`.
