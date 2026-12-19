# Google Tag Manager and GA4 setup

The site loads GTM only after consent to Statistics (ADR-0002). What GTM then
does is configured in the GTM and GA4 interfaces, not in this repository, so
this page is the reference for that configuration. Anything added in GTM must
match the privacy policy: a new tag, vendor or cookie first goes into
`src/data/` (see [privacy-policy.md](privacy-policy.md)).

## 1. GA4 property

In [Google Analytics](https://analytics.google.com/), create an account and a
GA4 property with a web data stream for `https://datawithnela.com`. Then, in
**Admin**:

| Setting                                                        | Value                        | Why                                                          |
| :------------------------------------------------------------- | :--------------------------- | :----------------------------------------------------------- |
| Account › Account details › Data Processing Terms              | accepted (automatic in EEA)  | Google acts as a processor (vendors.ts)                      |
| Account › Data sharing settings                                | all switched off             | Data is used only for this site's reports                    |
| Property › Data collection › Google signals                    | off                          | No cross-device or advertising data                          |
| Property › Data collection › Granular location and device data | off for all regions          | No city, user agent or device model; country is enough       |
| Property › Data retention › Event data retention               | 2 months                     | The policy promises 2 months; standard reports are unchanged |
| Property › Product links                                       | none                         | No Google Ads or other links                                 |
| Data stream › Enhanced measurement                             | on, except form interactions | Page views, scrolls, outbound clicks and downloads are free  |

Copy the **Measurement ID** (`G-…`) of the data stream.

## 2. GTM web container

In [Tag Manager](https://tagmanager.google.com/), create a **Web** container
for `datawithnela.com`. Put its ID (`GTM-…`) in `src/data/tags.ts` in a pull
request. The deploy job fails while the placeholder is still there.

The site itself sends GTM the consent state before the container loads:
`analytics_storage: granted` and every advertising signal `denied`. In
**Admin › Container Settings**, turn on **Enable consent overview** to see
which consent each tag requires.

## 3. Tags

**Google tag** (tag type _Google tag_):

- Tag ID: the Measurement ID from step 1.
- Configuration settings:
  - `cookie_expires` = `34128000` (395 days, the 13 months stated in the
    policy instead of Google's default of two years),
  - `allow_google_signals` = `false`,
  - `allow_ad_personalization_signals` = `false`.
- Trigger: _Initialization – All Pages_.

**One GA4 event tag per event** in `src/data/tracking-plan.ts` (tag type
_Google Analytics: GA4 Event_):

| Tag                        | Trigger (Custom Event) | Event parameters (Data Layer Variables) |
| :------------------------- | :--------------------- | :-------------------------------------- |
| GA4 – select_content       | `select_content`       | `content_type`, `content_id`            |
| GA4 – contact_email_copy   | `contact_email_copy`   | none                                    |
| GA4 – ui_preference_change | `ui_preference_change` | `preference_type`, `preference_value`   |

Add `page_language` and `theme_mode` to every event tag (or once, as shared
event settings). Create a **Data Layer Variable** for each parameter name.

Register the parameters as custom dimensions in GA4 (**Admin › Custom
definitions**, scope _Event_) so they appear in reports:
`content_type`, `content_id`, `preference_type`, `preference_value`,
`page_language`, `theme_mode`.

Do not create a tag for `consent_update`. It only tells GTM that consent
changed; acceptance rates come from the consent log in D1.

## 4. Test traffic

Automated tests never reach Google: Playwright replaces GTM with a stub. For
manual checks use GTM **Preview** and GA4 **DebugView**. To keep your own
visits out of reports, add the parameter `traffic_type` = `internal` to the
Google tag while previewing, and set the _Internal traffic_ data filter in GA4
to **Active** once you have confirmed it in DebugView.

## 5. Check before publishing the container

1. GTM **Preview** on the production site: before the banner decision, Tag
   Assistant shows nothing, because GTM is not loaded at all.
2. After **Accept all**: the Consent tab shows `analytics_storage: granted`
   and `ad_storage`, `ad_user_data`, `ad_personalization`: denied. Google tag
   and event tags fire.
3. In the browser's developer tools, **Application › Cookies** shows only
   `_ga` and `_ga_<ID>`, expiring in about 13 months.
4. **Privacy settings** in the footer, switch Statistics off, save: both
   cookies disappear, and the next page does not request `gtm.js`.
5. GA4 **DebugView** shows the events with the parameters from the plan, and
   nothing else.

Publish the container version with a short description, for example
`R2: GA4 config and tracking plan events`.
