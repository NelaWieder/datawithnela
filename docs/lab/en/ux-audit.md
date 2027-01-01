---
title: 'UX audit: the full account'
summary: 'The scope, the other defects, my choices and what I do not know yet.'
---

# UX audit: the full account

Before opening the site to search engines, I checked it against a written UX standard. Here is what came out of it: the defects, my choices and the reasons for them, and what I have not checked yet.

## How the audit worked

- **Scope.** Three passes through the standard: accessibility (WCAG 2.2), speed and the consent banner; then typography, spacing and touch feedback; finally the first screen and the project descriptions.
- **Division of work.** I prepared the standard with the help of Gemini, and Claude checked the site against it: it reviewed the code, measured the site in a browser and gave a location and a ready fix for every finding. It changed no files until I had decided.
- **Order.** Defects that get in the visitor's way came first, looks second. Each group of fixes is a separate change that can be reviewed and rolled back.

## What else the audit found

- **Lost focus.** For keyboard users, the ring that shows where you are was sometimes cut off or hidden behind the banner. It now stays visible.
- **Touch areas that were too small.** Small links and toggles were hard to hit with a finger. They now respond over at least 44 px while looking almost the same.

## My choices

- **Letters at line ends.** I noticed that Polish lines ended with "i", "z" or "w", which Polish typography avoids. The audit had missed it. The site now takes care of this on every build, and a test checks the finished lines.
- **Less motion.** I kept the slight press effect only for the main buttons, the banner buttons and "Copy address". Cards change just their border colour, because lifting suggests that the whole card is a link.
- **A banner title that is not a heading.** The banner comes before the content in the code, so its heading would be the first one on the page. As plain text, it does not precede the page title in a screen reader's list of headings.
- **Risks first, changes second.** Two places where a fix could do harm had to be checked before the work started: whether the site's security policy (CSP) would block the faster banner, and whether the labels on equal buttons would fit a 320 px screen.

## What I do not know yet

- **A real iPhone.** The tests pass in Chromium, Firefox and WebKit, the engine of Safari. The site has not been checked on a real iPhone yet.
- **Screen readers.** The automated accessibility audit passes, but it does not replace going through the site with a screen reader.
- **What users think.** An audit tells whether the site meets a standard. It does not tell whether a recruiter quickly finds what they need. Only research with people will show that.
