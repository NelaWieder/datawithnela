---
title: 'Case study: cookie consent on this site'
summary: 'I built a banner of my own instead of using an off-the-shelf consent platform. This is how it works, what it stores as proof and which costs I accepted.'
brief:
  - label: 'Question'
    text: 'How do I learn what is useful on a CV site and still leave visitors a real choice?'
  - label: 'Decision'
    text: 'A banner of my own in the site’s code. Refusing is as easy as accepting.'
  - label: 'Proof'
    text: 'Tests check the whole mechanism on every change, and every decision, a refusal included, leaves a record.'
---

# Case study: cookie consent on this site

## The question and the ground rules

On my CV site I wanted to know which sections readers actually find useful, and to leave everyone a real choice. Off-the-shelf consent management platforms (CMPs) handle this well for large sites, but they bring their own script, their own cookies and another data vendor. So I built the banner into the site's own code, around four rules:

1. Before a decision, the site stores nothing in the browser on its own (it only keeps the theme for the visit if someone switches it) and connects to no analytics service.
2. Rejecting is as easy as accepting.
3. Every tool with a different level of intrusion gets its own consent: Preferences (remembering the theme between visits), Statistics (Google Analytics 4 and the site's own daily event counts), and Session recordings and heatmaps (Mouseflow).
4. The proof of consent does not say who the visitor is, and a failure to store it never blocks the page.

## How it works

1. **First visit.** On desktop a slim bar appears at the bottom of the page; on a phone, a card at the bottom edge. It has two equal buttons, "Reject all" and "Accept all", and "Customise". The banner does not block scrolling or clicking.
2. **Settings.** The "Details" tab describes each category: who receives the data, which cookies are set and for how long. All switches are off by default. A link leads to the privacy policy, with a table of everything stored on the device.
3. **The decision applies at once.** The browser stores the choice. Only on consent does the site download Google Tag Manager, with advertising signals permanently denied.
4. **The proof goes to the server.** One record is stored in my database in the EU. If that fails, the choice still applies, and the browser retries once, on the next page view.
5. **Changing or withdrawing.** A "Privacy settings" link in the footer of every page opens the same panel. Withdrawing consent removes the Google Analytics and Mouseflow cookies and ends the recording, and the next page no longer downloads Google Tag Manager.
6. **Asking again.** The site asks again after 6 months, refusals included (good practice recommended by the French regulator CNIL), or when what I process changes.

## Proof of consent

Article 7(1) GDPR requires me to be able to demonstrate that consent was given. According to the EDPB Guidelines 05/2020 (para. 108), pointing to a correctly configured website is not enough: you need to show when, how and on the basis of what information someone decided. So every decision, a refusal included, is one row in the database:

| Field                                     | What it answers                                                                                                |
| :---------------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| `consent_id`                              | Which decision: a random identifier the visitor can see in the settings                                        |
| `decided_at`, `received_at`               | When: the browser's clock and the server's clock, which the visitor cannot set                                 |
| `policy_version`, `banner_hash`           | What they saw: the policy version and a fingerprint of the banner text; the full texts are in a public archive |
| `site_version`                            | Which code: the public, dated commit the banner was built from                                                 |
| `method`                                  | How they decided: "Accept all", "Reject all" or saved settings                                                 |
| `preferences`, `statistics`, `recordings` | What they chose, separately for each category                                                                  |
| `lang`, `action`                          | In which language, and whether it was a first choice, a change or a withdrawal                                 |

**What I deliberately leave out.** The IP address, the user agent, the country and anything else that could recognise a device. The proof does not need to identify a person (EDPB 05/2020, para. 106): whoever relies on it quotes their `consent_id`.

**Changing a decision.** It adds a new row. Earlier rows are never edited.

**How long.** 3 years from the decision, even after consent is withdrawn, because claims related to the consent can be brought for that long. After that, a daily job deletes the proof.

## Decisions and trade-offs

Separate consent for recordings, loading Google only after consent and the scope of the proof are described below this article. These are the remaining choices.

| Decision                            | Rejected alternative            | Why                                                                                                                             | The cost I accept                                                   |
| :---------------------------------- | :------------------------------ | :------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------ |
| Own banner in the site's code       | An off-the-shelf CMP            | No extra vendor, script or cookies; the banner text and logic are public and tested                                             | Maintenance and legal compliance are on me                          |
| No cryptographic signing of records | HMAC signatures or a hash chain | The same person controls the database and the code, and the public GitHub history guarantees the code cannot be quietly changed | A database record could in theory be altered; I say so openly       |
| No marketing category               | A spare category "for later"    | A switch for a tool that does not exist would not be honest                                                                     | Every new tool needs a new policy version and asking visitors again |

## How I verify it

Every change passes automated tests before it reaches the site:

- **Without consent.** Opening a page stores nothing and makes no connection outside my domain. After a refusal there is no request to Google.
- **Separate consents.** Consent to Statistics alone sends not a single request to Mouseflow.
- **Withdrawal.** The `_ga` cookies are gone and the recording stops.
- **Equal buttons.** "Accept" and "Reject" have the same width, height and colours on a phone, a tablet and a desktop.
- **Storage failure.** When the server returns an error, the choice applies and the record is sent again exactly once.
- **True to the description.** Every cookie, browser storage key and domain must be in the registry the privacy policy is generated from. The database cannot have a column for an IP address or a user agent.
- **Accessibility.** Both tabs of the banner pass an automated WCAG audit.

By hand, I check in GTM Preview and GA4 DebugView that after consent only the events in the measurement plan arrive. After launch I run the storage test against the live site to catch anything the hosting might add.

## What comes next

- **Digital Omnibus.** The EU is reworking the cookie rules. The Council adopted its position on 21 October 2026 (including an exemption for aggregated audience measurement and a ban on asking again for 4 months after a refusal); Parliament has not yet. Until the changes take effect, the banner follows the current rules, and the data registry makes it quick to adjust the categories.
