---
title: 'How I used AI'
summary: 'AI speeds up the execution. Direction, quality and legal compliance are my responsibility.'
---

# How I used AI

This project was built in collaboration with AI, and its share is disclosed: every commit prepared with Claude's help is marked in the repository history. The places where the first proposal was not enough say the most about how we work, so I start with those.

## Where I changed direction

- **Session recordings.** The plan was to use Microsoft Clarity. I rejected it after reading its terms, which make Microsoft an independent controller entitled to use the data for advertising. I chose Mouseflow, which acts as a processor.
- **Proof of consent.** The first proposal was too narrow: it could not show exactly what the visitor had seen. After reviewing EDPB and CNIL guidance, I added the server time, the code version, how the decision was made and an archive of banner texts.
- **Email deletion.** The privacy policy promised to delete emails before any mechanism existed to do it. I required a script that filters by recipient address and has a preview mode, and I enabled deletion only after confirming it affects the right messages and nothing else.
- **Site theme.** The first version remembered the theme permanently, without asking. I set a rule that I do not simplify features at the expense of privacy: the theme follows the device without storing anything, a manual choice lasts until the end of the visit, and it is remembered between visits only with consent.
- **Consent banner.** I set the standard for the copy: clear, short and professional. I moved technical details to the privacy policy and chose the two-tab layout after comparing variants on desktop and mobile.
- **Google Tag Manager configuration.** AI prepared a container import file and judged the import preview to be correct. I imported it into a separate workspace first and noticed that the container settings no longer saw my GA4 destination. I questioned the configuration, and I was right: the file replaced the GA4 destination with an older Google tag that container settings, such as the internal traffic rule, do not cover. I stopped the error before publishing, and the full file was replaced with a smaller one that only adds page speed measurement.
- **Logo.** Two rounds of AI proposals did not convince me, because the mark had to be clearly about data. The idea that worked was mine: a growth line on a chart that forms the letter N. AI drew the variants and I chose the final one.

## How the work is split

AI acts as an implementer, a brainstorming partner and a technology researcher: it writes code and automated tests and prepares alternative solutions. I set the goals and principles, make the decisions, verify the results and answer for regulatory compliance.

I do not read every line of code. I check what I am responsible for: the goal, the scope, how the site behaves and what it means for the visitor. What I cannot judge by looking at the site has to be confirmed by tests and automated security analysis of the code.

## Verification over trust

- I check key legal and technical claims against primary sources: legislation, guidance from the EDPB and supervisory authorities, and vendor documentation.
- I cross-check the answers of several AI tools: one implements, another acts as a reviewer.
- Automated tests guard the facts: nothing loads before consent, and everything stored on the device is described in the privacy policy. By hand, I assess what a test cannot measure: alignment with the project's values, respect for privacy, consistency, and how much effort the site asks of a visitor.

## The path of a change: from idea to production

The [2025 DORA report](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report) shows that teams using AI ship more, but less reliably when they lack tests and fast feedback. So every change, including the ones prepared by AI, goes through the same process. It follows standard industry practice, scaled to a one-person project.

1. **Goal and decision.** I start with what should change and why. Larger decisions are written up as ADRs before any code exists.
2. **Separate branch and pull request.** AI prepares the change on its own branch and describes it in a pull request: what, why, how it was tested and what to check. One branch covers one thing, because a small change is easier to review and to roll back.
3. **Automated gates.** Every pull request triggers the checks: site build, accessibility (WCAG 2.2 AA), privacy guards (before consent, nothing is stored on the device and no request goes to a third-party domain), PDF length and a performance budget. A red result blocks the merge. A rule that must never be broken is a test, not a request to the AI.
4. **Preview.** Every pull request gets a temporary copy of the site with a separate test database and no analytics tools. I check it on mobile and desktop, in both themes and both languages.
5. **Review and merge.** I check that the description matches the goal and that the changed files match the description. I question every change to files that affect privacy, the database or deployments. I merge; AI never does.
6. **Deployment.** After the merge, the checks run again, and production receives exactly the files that passed them. A post-deployment test confirms the site responds, and rolling back to the previous version is documented step by step.

## What I deliberately left out

- **Approval by a second person.** In a one-person project it would be a formality with nothing behind it. Tests, the preview and my own review fill that role. I will switch it on when a second person joins.
- **A permanent staging environment.** A separate preview for each change is easier to maintain and never drifts away from production.
- **Gradual rollouts.** At this level of traffic, 5% of visits means one or two people, which tells you nothing. I rely on testing before deployment and a fast rollback instead.
- **Formal tracking of DORA metrics.** With a few deployments a week the numbers would mean nothing, for the same reason I do not run A/B tests on this site.

## Principles

- AI does not make decisions, especially on privacy and legal matters.
- I do not ship a solution unless I can explain how it works and what it leads to. That covers every configuration step, from buying the domain to the database and deployments.
- AI does not accept terms of service on my behalf, and it only has access to the resources a given task needs.

## Takeaways

AI dramatically shortens the path from idea to prototype. A polished, stable and dependable version still takes judgement, verification and follow-through, and that is where I focus my work. AI likes to take shortcuts, so I ask about limits and alternatives before I accept an answer.

The speed-up also changes the nature of the work: one person runs many threads in parallel, and the decisions AI should not make come up far more often. So I set priorities deliberately and do not delegate responsibility.

**I know what AI can do and how to use it responsibly to achieve better results.**
