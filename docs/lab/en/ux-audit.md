---
title: 'UX audit: what I improved on this site'
summary: 'Every test was green and the site still had defects. An audit and a careful look at the page revealed them.'
---

# UX audit: what I improved on this site

Before opening the site to search engines, I checked it against a written UX standard. Here is what came out of it: the defects, my choices and the reasons for them, and what I have not checked yet.

## How the audit worked

- **Scope.** Three passes through the standard: accessibility (WCAG 2.2), speed and the consent banner; then typography, spacing and touch feedback; finally the first screen and the project descriptions.
- **Division of work.** I prepared the standard with the help of Gemini, and Claude checked the site against it: it reviewed the code, measured the site in a browser and gave a location and a ready fix for every finding. It changed no files until I had decided.
- **Order.** Defects that get in the visitor's way came first, looks second. Each group of fixes is a separate change that can be reviewed and rolled back.

## What the audit found

- **An unequal choice in the banner.** On a phone, "Accept all" was twice as wide as "Reject all", which nudges the visitor towards one answer. The test only compared styles in the code, so it noticed nothing. It now measures the buttons on screen at five widths.
- **A slow first view.** The banner waited for a script and delayed the CV to 2.6–2.7 s. It now appears together with the page, and the same measurement gives 0.9 s.
- **Lost focus.** For keyboard users, the ring that shows where you are was sometimes cut off or hidden behind the banner. It now stays visible.
- **Touch areas that were too small.** Small links and toggles were hard to hit with a finger. They now respond over at least 44 px while looking almost the same.

## My choices

- **Looks before the rule.** The guideline says at most 75 characters per line. Once it was in place, half of every wide card was empty, so I rejected that layout. Out of three variants I chose labels on the left and descriptions on the right: the card is filled and the points can be scanned by name alone. The price is longer lines, up to about 110 characters.
- **Letters at line ends.** I noticed that Polish lines ended with "i", "z" or "w", which Polish typography avoids. The audit had missed it. The site now takes care of this on every build, and a test checks the finished lines.
- **Less motion.** I kept the slight press effect only for the main buttons, the banner buttons and "Copy address". Cards change just their border colour, because lifting suggests that the whole card is a link.
- **A banner title that is not a heading.** The banner comes before the content in the code, so its heading would be the first one on the page. As plain text, it does not precede the page title in a screen reader's list of headings.
- **Risks first, changes second.** Two places where a fix could do harm had to be checked before the work started: whether the site's security policy (CSP) would block the faster banner, and whether the labels on equal buttons would fit a 320 px screen.

## What I do not know yet

- **A real iPhone.** The tests pass in Chromium, Firefox and WebKit, the engine of Safari. The site has not been checked on a real iPhone yet.
- **Screen readers.** The automated accessibility audit passes, but it does not replace going through the site with a screen reader.
- **What users think.** An audit tells whether the site meets a standard. It does not tell whether a recruiter quickly finds what they need. Only research with people will show that.
