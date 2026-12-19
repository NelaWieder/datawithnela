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
