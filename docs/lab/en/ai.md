---
title: 'How I used AI'
summary: 'AI speeds up the execution. Direction, quality and legal compliance are my responsibility.'
---

# How I used AI

This project was built in collaboration with AI, and its share is disclosed: every commit prepared with Claude's help is marked in the repository history. The places where the first proposal was not enough say the most about how we work, so I start with those.

## Where I changed direction

- **Session recordings.** The plan was to use Microsoft Clarity. Its terms make Microsoft an independent controller that may use the data for advertising, so I rejected it. I chose Mouseflow, which acts as a processor.
- **Proof of consent.** The first proposal could not show exactly what the visitor had seen. After reviewing EDPB and CNIL guidance, I added the server time, the code version, how the decision was made and an archive of banner texts.
- **Email deletion.** The privacy policy promised to delete emails before any mechanism existed to do it. I required a script that filters by recipient address and has a preview mode, and I switched it on only after confirming it affects the right messages and nothing else.
- **Site theme.** The first version remembered the theme permanently, without asking. Now a manual choice lasts until the end of the visit, and it is remembered between visits only with consent.
- **Google Tag Manager configuration.** AI judged the import file it had prepared to be correct. I imported it into a separate workspace first and noticed that the container settings no longer saw my GA4 destination. The file replaced it with an older Google tag that settings such as the internal traffic rule did not cover. I stopped the error before publishing.
- **Logo.** Two rounds of AI proposals did not convince me, because the mark had to be clearly about data. The idea that worked was mine: a growth line on a chart that forms the letter N. AI drew the variants and I chose the final one.

## Who is responsible for what

AI writes code and tests, researches technology and prepares alternative solutions. I set the goals and principles, make the decisions and answer for regulatory compliance.

- **What I do not do.** I do not read every line of code. I check the goal, the scope, how the site behaves and what it means for the visitor. What I cannot judge by looking at the site has to be confirmed by tests and automated security analysis of the code.
- **The limit.** I do not ship a solution unless I can explain how it works and what it leads to.
- **Sources.** I check key legal and technical claims against legislation, guidance from supervisory authorities and vendor documentation. One AI tool's answer is reviewed by another.
- **Access.** AI does not accept terms of service on my behalf, and it only uses the resources a given task needs.

## The path of a change: from idea to production

The [2025 DORA report](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report) shows that teams using AI ship more, but less reliably when they lack tests and fast feedback. So every change goes through the same process.

1. **Goal and decision.** I start with what should change and why. Larger decisions are written up as ADRs before any code exists.
2. **Separate branch and pull request.** AI prepares the change on its own branch and describes it: what, why, how it was tested and what to check. One branch covers one thing, because a small change is easier to review and to roll back.
3. **Automated gates.** Tests check the site build, accessibility, privacy, PDF length and speed. A red result blocks the merge. A rule that must never be broken is a test, not a request to the AI.
4. **Preview.** Every change gets a temporary copy of the site with a separate test database and no analytics tools. I check it on mobile and desktop, in both themes and both languages.
5. **Review and merge.** I check that the changed files match the description, and I question every change that affects privacy, the database or deployments. I merge; AI never does.
6. **Deployment.** Production receives exactly the files that passed the tests. A post-deployment test confirms the site responds, and rolling back to the previous version is documented step by step.

## What I deliberately left out

- **Approval by a second person.** In a one-person project it would be a formality with nothing behind it. I will switch it on when a second person joins.
- **A permanent staging environment.** A separate preview for each change is easier to maintain and never drifts away from production.
- **Gradual rollouts.** At this level of traffic, 5% of visits means one or two people, which tells you nothing.
- **Formal tracking of DORA metrics.** With a few deployments a week the numbers would mean nothing, for the same reason I do not run A/B tests on this site.

## Takeaways

AI dramatically shortens the path from idea to prototype. A polished, stable and dependable version still takes judgement, verification and follow-through. AI likes to take shortcuts, so I ask about limits and alternatives before I accept an answer.

The nature of the work changes too: one person runs many threads in parallel, and the decisions AI should not make come up far more often. So I set priorities deliberately and do not delegate responsibility.

**I know what AI can do and how to use it responsibly to achieve better results.**
