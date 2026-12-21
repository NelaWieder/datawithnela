---
title: 'How I used AI'
summary: 'AI speeds up the execution. Direction, quality and legal compliance are my responsibility.'
---

# How I used AI

This project was built in collaboration with AI, and its share is disclosed: every commit prepared with Claude's help is marked in the repository history. AI speeds up the execution. Direction, quality and legal compliance are my responsibility.

## How the work is split

AI acts as an implementer, a brainstorming partner and a technology researcher: it writes code and automated tests and prepares alternative solutions. I set the goals and principles, make the decisions, verify the results and answer for regulatory compliance. I review every change before it is merged and test it by hand.

## Verification over trust

- I check key legal and technical claims against primary sources: legislation, guidance from the EDPB and supervisory authorities, and vendor documentation.
- I cross-check the answers of several AI tools: one implements, another acts as a reviewer.
- Automated tests guard the facts: nothing loads before consent, and everything stored on the device is described in the privacy policy. By hand, I assess what a test cannot measure: alignment with the project's values, respect for privacy, consistency, and how much effort the site asks of a visitor.

## The path of a change: from idea to production

DORA research shows that AI increases the volume of changes, but also the risk of failures after deployment. So before speeding up, I built a process that every change goes through, including the ones prepared by AI. It follows standard industry practice, scaled to a one-person project.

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

## Where I changed direction

- **Proof of consent.** The first proposal was too narrow. After reviewing EDPB and CNIL guidance, I extended it with the server time, the code version, how the decision was made and an archive of banner texts.
- **Session recordings.** I rejected Microsoft Clarity after reading its terms, which make Microsoft an independent controller entitled to use the data for advertising. I chose Mouseflow, which acts as a processor.
- **Email retention.** The policy promised more than the mechanism behind it delivered. I required a script that filters by recipient address and has a preview mode, and I enabled deletion only after confirming it affects the right messages and nothing else.
- **Consent banner.** I set the standard for the copy: clear, short and professional. I moved technical details to the privacy policy and chose the two-tab layout after comparing variants on desktop and mobile.
- **Site theme.** Instead of the simplest option, I adopted a principle: we do not simplify features at the expense of the user or their privacy. The theme follows the device setting without storing anything, a manual choice lasts until the end of the visit, and it is remembered between visits only with consent.

## Principles

- AI does not make decisions, especially on privacy and legal matters.
- I do not ship anything I do not understand. I go through every configuration step, from buying the domain to the database and deployments, knowing what I am doing and why.
- AI does not accept terms of service on my behalf, and it only has access to the resources a given task needs.

## Takeaways

AI dramatically shortens the path from idea to prototype. A polished, stable and dependable version still takes judgement, verification and follow-through, and that is where I focus my work. The speed-up also changes the nature of the work: one person runs many threads in parallel, and the decisions AI should not make come up far more often. So I set priorities deliberately and do not delegate responsibility.

**I know what AI can do and how to use it responsibly to achieve better results.**
