---
title: '0 analytics scripts without consent'
summary: 'Google Analytics and Mouseflow are not even downloaded until you switch them on in the banner. Refusing takes one click, the same as accepting.'
---

# 0 analytics scripts without consent

## What each decision switches on

| Decision                | Google Analytics 4 | Mouseflow | Own statistics |
| :---------------------- | :----------------- | :-------- | :------------- |
| Before a decision       | 0                  | 0         | 0              |
| “Reject all”            | 0                  | 0         | 0              |
| Statistics only         | **runs**           | 0         | **runs**       |
| Session recordings only | 0                  | **runs**  | 0              |
| “Accept all”            | **runs**           | **runs**  | **runs**       |

0 means that the tool does not start and sends nothing. An automated test checks every row before a change reaches the site.

## Google has two consent modes. I chose the one that gives me less data

Consent Mode v2 can be set up in two ways. In Advanced mode, Google's tags load straight away and keep sending signals after a refusal, only without cookies. Google uses them to estimate the missing data. In Basic mode, nothing loads before consent.

Advanced is tempting, because it promises fuller reports. But [modelling in GA4](https://support.google.com/analytics/answer/11161109) needs at least 1,000 events a day from people who refused, for 7 days, and 1,000 daily users who agreed. A CV site has nowhere near that traffic. I would be sending Google signals from people who said no, and getting nothing in return.

I chose Basic: Google Tag Manager is downloaded only after consent to statistics, and advertising signals are switched off for good.

> **What it costs me.** GA4 does not see people who refused, so its reports run low. It cannot tell me the share of people who agree either. I work that out from my own database of decisions, which includes refusals.

## Agreeing to statistics is not agreeing to be recorded

Statistics say how many people opened a page and what they clicked. A session recording replays one person's cursor movements, scrolling and every step. If both purposes shared one switch, nobody could agree to the first without the second. So recordings have a switch of their own.

The plan was Microsoft Clarity: free, with no limit on recordings. Before setting it up, I read the terms. Under section 4.4(c), Microsoft is an independent controller of the data and may use it for advertising profiles, among other things. Someone who lets me record one visit to a CV site would hardly expect that.

I chose Mouseflow, which processes the data only on my instructions and keeps it in the EU for a month.

> **What it costs me.** A limit of 500 sessions a month instead of no limit, and one more switch in the banner.

## Proving consent without knowing who gave it

The GDPR requires me to be able to demonstrate consent. A screenshot of a correctly configured banner is not enough. I have to show when someone decided, how, and what they saw at that moment. So every decision, a refusal included, is one row in a database in the EU. These are the main fields of an example row, with invented values:

| Field            | Value                                  | What it tells me                                |
| :--------------- | :------------------------------------- | :---------------------------------------------- |
| `consent_id`     | `3f0c9a52-7b1e-4d86-9c40-5e2a81d7f613` | a random number, shown in the settings          |
| `decided_at`     | `2027-01-01T18:42:07.315Z`             | when, by the browser's clock                    |
| `received_at`    | `2027-01-01T18:42:07.502Z`             | when, by the server's clock                     |
| `policy_version` | `3.1`                                  | which policy applied                            |
| `banner_hash`    | `e6fc6a56cd522cdf`                     | the exact banner text, kept in a public archive |
| `site_version`   | `4cec9a9`                              | the exact version of the code                   |
| `method`         | `save_settings`                        | which button was used                           |
| `statistics`     | `granted`                              | consent to statistics                           |
| `recordings`     | `denied`                               | no consent to recordings                        |

There is no IP address, country or browser information here. Anyone who wants to refer to their decision quotes the number they see in the privacy settings. A change of mind does not overwrite the row: withdrawing consent adds a new one.

> **What it costs me.** Without that number, I cannot link a decision to a person. And if my API is down, the proof may be missing, because the visitor's choice applies at once and does not wait to be recorded.

## Every test was green, and a foreign script appeared anyway

After the first deployment, a check of the live site found a script on every page that is not in my code. Cloudflare, which hosts the site, adds its own statistics by default, even before consent. The tests before publishing could not see it, because the script was added only on the server. The test after deployment missed it too: Cloudflare adds the script only for real browsers.

I switched the feature off. The test that follows every deployment now requests pages the way Chrome does and fails if it finds a script that is not mine.
