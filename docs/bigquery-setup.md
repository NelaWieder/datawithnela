# BigQuery setup

A daily copy of the GA4 events for analysis in SQL (ADR-0014). Nothing in the
browser changes: the copy is made between Google's servers.

## Before you start

- Policy version 3.0 is live. It describes the copy, so it must come first.
- GA4 passed the checks in [GTM setup](gtm-setup.md#4-check-before-publishing-the-container).

## 1. Google Cloud project

1. Open [BigQuery](https://console.cloud.google.com/bigquery) with the Google
   account that owns the GA4 property and create a project, for example
   `datawithnela`.
2. Do **not** add a billing account. The console shows that the project is in the
   **sandbox**: no charges are possible, tables expire after 60 days.
3. Accept the Cloud Data Processing Addendum if the console asks for it, and
   check which Google company is the contracting party. The policy names Google
   Cloud Poland Sp. z o.o. (`src/data/vendors.ts`); correct it if it differs.

## 2. Link in GA4

**Admin › Product links › BigQuery links › Link**:

| Setting                                 | Value               | Why                                                  |
| :-------------------------------------- | :------------------ | :--------------------------------------------------- |
| Project                                 | the one from step 1 |                                                      |
| Data location                           | European Union (EU) | Cannot be changed later without deleting the dataset |
| Advertising identifiers for app streams | off                 | Not used                                             |
| Event data                              | Daily               | Streaming does not work in the sandbox               |
| User data                               | off                 | Events are enough                                    |

## 3. Check

The first table should appear within 48 hours as `analytics_<property>.events_<date>`.

1. Dataset details: data location `EU`. Table details: an expiry date 60 days
   after creation.
2. Every event carries consent and belongs to the measurement plan (replace the
   project, property and dates):

   ```sql
   SELECT
     event_name,
     privacy_info.analytics_storage AS consent,
     COUNT(*) AS events
   FROM `PROJECT.analytics_PROPERTY.events_*`
   WHERE _TABLE_SUFFIX BETWEEN '20270101' AND '20270131'
   GROUP BY event_name, consent
   ORDER BY events DESC;
   ```

   `consent` must be `Yes` in every row. Next to the plan's events, expect only
   GA4's automatic ones (`session_start`, `first_visit`, `user_engagement`) and
   Enhanced Measurement (`page_view`, `scroll`, `click`, `file_download`).

If no table appears, or the console asks for a card, stop: ADR-0014 is then
revisited.

## 4. Rules for the data

- Only the owner of the project has access to the dataset.
- Adding a billing account ends the sandbox and its automatic limits. It needs a
  new decision and a check that tables still expire after 60 days.
- Do not copy raw events to another table or file: a copy starts a new 60-day
  period. Save aggregates only.
- Publish no group smaller than 10 sessions.
- **Deletion request:** the person gives the value of their `_ga` cookie. Find
  the days on which its last two parts occur in `user_pseudo_id`, delete the whole `events_`
  tables of those days, and submit the same identifier for deletion in GA4.

## Undo

Delete the link in GA4 (**BigQuery links**), then the dataset in BigQuery. GA4
itself keeps working. Then remove BigQuery from the policy in a new version.
