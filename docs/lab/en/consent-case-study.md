---
title: 'Case study: cookie consent on this site'
summary: 'How I built a consent banner that offers a real choice, loads nothing before a decision and can prove every consent without storing an IP address or browser details.'
brief:
  - label: 'Question'
    text: 'How do I learn what is useful on a CV site and still leave visitors a real choice?'
  - label: 'Decision'
    text: 'A banner of my own in the site’s code. Nothing optional loads before consent, and refusing is as easy as accepting.'
  - label: 'Proof'
    text: 'Every decision is a row in a database in the EU, without an IP address or user agent. Tests check the whole mechanism on every change.'
---

# Case study: cookie consent on this site

## The question and the ground rules

On my CV site I wanted to know which sections readers actually find useful. The question was: how do I measure that so every visitor has a genuine choice, and I can show at any time what they agreed to?

Off-the-shelf consent management platforms (CMPs) handle this well for large sites, but they bring their own script, their own cookies and another data vendor. On a site meant to demonstrate privacy-first measurement, I built the banner into the site's own code instead, around five rules:

1. Before a decision, the site stores nothing in the browser and connects to no analytics service. Google Tag Manager is not even downloaded.
2. Rejecting is as easy as accepting: the same button, in the same place, with the same look.
3. Every tool with a different level of intrusion gets its own consent. Today there are three categories to choose from: Preferences (remembering the theme between visits), Statistics (Google Analytics 4 and the site's own daily event counts), and Session recordings and heatmaps (Mouseflow).
4. The proof of consent does not say who the visitor is: no IP address, no user agent, no fingerprint. It holds only a random identifier, which is pseudonymous data.
5. A failure to store the proof never blocks the page or the visitor's choice.

## How it works

1. **First visit.** On desktop a slim bar appears at the bottom of the page; on a phone, a card at the bottom edge. The "Consent" tab gives a short statement of purpose, two equal buttons, "Reject all" and "Accept all", and "Customise". The banner does not block scrolling or clicking. Until you choose, nothing is switched on.
2. **Settings.** The "Details" tab lists each category with a one-sentence description: who receives the data (Google or Mouseflow, each as a processor), which cookies are set and for how long. All switches are off by default. A link leads to the privacy policy, with a table of everything stored on the device and a note on browser settings.
3. **The decision applies at once, locally.** The browser stores the choice and a random decision identifier (`consent_id`). Only on consent does the site download GTM, already carrying the stored consent state, with advertising signals permanently denied (Consent Mode v2, Basic mode).
4. **The proof goes to the server.** In parallel, the browser sends one record to my API on Cloudflare. The server validates it against a strict schema, adds its own time of receipt and stores it in a D1 database kept in the EU.
5. **If storing fails.** The choice still applies. The record gets a local "pending" flag and the browser retries once, on the next page view.
6. **Changing or withdrawing.** A "Privacy settings" link in the footer of every page opens the same panel. Withdrawing consent removes the Google Analytics and Mouseflow cookies and ends the recording, and the next page no longer downloads GTM. Every change is a new proof record with the same `consent_id`.
7. **Asking again.** After 6 months (good practice recommended by the French regulator CNIL, applied to refusals too), or when what I process changes (a new major version of the policy), the site asks again.

## Proof of consent

Article 7(1) GDPR requires the controller to be able to demonstrate that consent was given. The EDPB Guidelines 05/2020 (para. 108) make clear that pointing to a correctly configured website is not enough: you need to show when, how and on the basis of what information someone decided. Every decision, a refusal included, is one row in the database:

| Field                                     | What it answers                                                                                                                          |
| :---------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| `consent_id`                              | Which decision: a random identifier the visitor can see in the settings and quote to refer to it                                         |
| `decided_at`, `received_at`               | When: the browser's clock and the server's clock, which the visitor cannot set                                                           |
| `policy_version`, `banner_hash`           | What they saw: the policy version and a fingerprint of the banner text; every version's full text is archived publicly in the repository |
| `site_version`                            | Which code: the commit the banner was built from, public and dated                                                                       |
| `method`                                  | How they decided: "Accept all", "Reject all" or saved settings                                                                           |
| `preferences`, `statistics`, `recordings` | What they chose, separately for each category                                                                                            |
| `lang`, `action`                          | In which language, and whether it was a first choice, a change or a withdrawal                                                           |

**What I deliberately leave out.** The IP address, the user agent, the country and anything else that could recognise a device. The proof does not need to identify a person: whoever relies on it simply quotes their `consent_id`. A CI test fails if the table ever gains a column whose name suggests such data.

**Append-only.** Records are never edited. A changed decision is a new row, and a repeated submission of the same decision is ignored.

**Legal basis and retention.** I keep the proof under Article 6(1)(c) in conjunction with Article 7(1) GDPR, as the German supervisory authorities (DSK) advise, not on the basis of consent itself. It stays after consent is withdrawn, for 3 years from the decision, which is as long as claims related to the consent can be brought. After that, a daily job in the Worker deletes it.

## Decisions and trade-offs

| Decision                                                | Rejected alternative                         | Why                                                                                                                             | The cost I accept                                                                                                    |
| :------------------------------------------------------ | :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------- |
| Own banner in the site's code                           | An off-the-shelf CMP                         | No extra vendor, script or cookies; the banner text and logic are public and tested                                             | Maintenance and legal compliance are on me                                                                           |
| Consent Mode Basic: GTM only after consent              | Consent Mode Advanced                        | Advanced sends cookieless pings to Google before any decision, which is also access to the device (EDPB 2/2023)                 | No conversion modelling; GA4 does not see visitors who refused. I calculate the acceptance rate from my own database |
| Proof without IP or user agent                          | Truncated or hashed IP, as many CMPs do      | Proof does not require identifying the person (EDPB 05/2020, para. 106)                                                         | I cannot link a decision to a person unless they quote their `consent_id`                                            |
| Fail-open for the visitor                               | Blocking the page until the proof is stored  | An outage of my API must not penalise the visitor or force consent                                                              | During an outage a proof record may be missing; one retry narrows that gap                                           |
| No cryptographic signing of records                     | HMAC signatures or a hash chain              | The same person controls the database and the code, and the public GitHub history guarantees the code cannot be quietly changed | A database record could in theory be altered; I say so openly                                                        |
| Session recordings kept separate, not Microsoft Clarity | Clarity under the same consent as statistics | Clarity's terms make Microsoft an independent controller that may use the data for advertising profiles                         | A third category on the banner; I chose Mouseflow, which acts as a processor and keeps data in the EU                |
| No marketing category                                   | A spare category "for later"                 | A switch for a tool that does not exist would not be honest                                                                     | Every new tool needs a new policy version and asking visitors again                                                  |

## How I verify it

Every change to the repository passes automated tests before it reaches the site:

- **Nothing happens before a decision.** A test browser opens every page and checks that no cookie or browser storage entry was created and that no connection left my domain.
- **Everything is documented.** Every cookie, browser storage key and domain the site contacts must be in the registry the privacy policy is generated from. Otherwise the test fails and the change cannot be published.
- **The buttons are equal.** A test measures "Accept" and "Reject" on a phone, a tablet and a desktop: the same width, height and colours.
- **Rejecting does not load Google.** After a refusal there is no request to GTM; after consent, the first command in the `dataLayer` is the consent state with advertising signals denied.
- **API failure.** A test simulates a server error and checks that the choice applies, the record waits and is retried exactly once.
- **Recordings only with their own consent.** Consent to Statistics alone sends not a single request to Mouseflow. Consent to recordings loads the script, and withdrawing it stops the recording.
- **Withdrawal.** After withdrawal the `_ga` cookies are gone, and focus returns to where the settings were opened.
- **Data contract.** The database columns must match exactly the fields the API accepts, and none may look like an IP address or a user agent.
- **Accessibility.** Both layers of the banner pass an automated WCAG audit.

By hand, I check in GTM Preview and GA4 DebugView that nothing reaches Google before consent, and that after consent only the events in the measurement plan arrive. After launch I run the same storage test against the live site to catch anything the hosting might add.

## What comes next

- **Digital Omnibus.** The EU is reworking the cookie rules. The Council adopted its position on 21 October 2026 (including an exemption for aggregated audience measurement and a ban on asking again for 4 months after a refusal); Parliament has not yet. Until the changes take effect, the banner follows the current rules, and the data registry makes it quick to adjust the categories.
