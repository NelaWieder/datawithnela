---
id: '0010'
title: 'Open to AI search and AI training, measured rather than assumed'
summary: 'More recruiters now ask an AI assistant instead of a search engine, so every AI crawler, training ones included, may read the site. A plain-text summary at /llms.txt and structured data help assistants describe the CV correctly, and the AI agent log shows which of these they actually use.'
status: accepted
date: 2026-12-19
featured: true
---

# ADR-0010: Open to AI search and AI training, measured rather than assumed

## Context

The site exists to be found by people who hire. Increasingly they ask
ChatGPT, Claude, Perplexity or Google's AI Mode ("who is a privacy-first
product analyst in Poland?") instead of typing a query into a search box.
Each operator runs separate crawlers with separate controls:

| Operator   | Search and answers                  | Fetch on a user's request | Model training    |
| :--------- | :---------------------------------- | :------------------------ | :---------------- |
| OpenAI     | `OAI-SearchBot`                     | `ChatGPT-User`            | `GPTBot`          |
| Anthropic  | `Claude-SearchBot`                  | `Claude-User`             | `ClaudeBot`       |
| Perplexity | `PerplexityBot`                     | `Perplexity-User`         | (none published)  |
| Google     | `Googlebot` (AI Overviews, AI Mode) | (none)                    | `Google-Extended` |

Blocking a training crawler does not remove a site from that operator's
search answers; the controls are independent (OpenAI and Anthropic crawler
documentation, December 2026).

Two further facts shaped the decision:

- Google's guide to its generative AI features (updated 2026-12-02) says
  they rely on ordinary Search ranking, need no special markup, and that
  Google does not use `llms.txt`. Good SEO is the basis of AI visibility.
- Cloudflare can block AI crawlers at the edge and prepend its own rules to
  `robots.txt` (AI Crawl Control, managed robots.txt). A setting in the
  dashboard can therefore silently override this repository.

## Decision

- **Every crawler is welcome, training included.** Nela's decision: the
  content is a public CV written to be read, and being known to models
  without a live search is part of the goal. `robots.txt` says so for all
  agents, names the main AI crawlers explicitly and adds Cloudflare's
  content signals `search=yes, ai-input=yes, ai-train=yes`.
- **`/llms.txt`** is generated at build time from the same content files as
  the CV: who Nela is, skills, experience, projects and the featured Lab
  decisions with links. It costs one small file and cannot drift from the
  pages.
- **Structured data** (`Person`, `ProfilePage`, `WebSite`) describes skills
  (`knowsAbout`), education and profiles elsewhere (`sameAs`), because that
  is what both search engines and assistants match a question against.
- **Cloudflare settings stay on Allow** for the AI search, agent and
  training categories, and managed robots.txt stays off
  (docs/operations.md).
- **Measured, not assumed.** The AI agent log (ADR-0007) already counts bot
  requests per path, `/llms.txt` included. After a few months the Lab can
  show which crawlers came and whether any of them read `llms.txt`.

## Alternatives considered

| Option                                 | Why not                                                                                       |
| :------------------------------------- | :-------------------------------------------------------------------------------------------- |
| Allow AI search, block training        | Hides the CV from what models know without a live search; the text is meant to be public      |
| Leave `robots.txt` at `Allow: /` only  | Correct today, but the intent is not visible and a later broad rule could block AI crawlers   |
| No `llms.txt`, since Google ignores it | Coding agents and some AI tools read it; it is cheap, generated and measurable                |
| Separate pages or FAQ written for AI   | Google calls pages made only for AI answers scaled content abuse; the CV itself is the source |

## Consequences and trade-offs

- **Licence stays as it is.** Allowing crawlers does not grant rights to the
  content: it remains all rights reserved (ADR-0000). In practice, text that
  is used for training cannot be taken back.
- **Signals are voluntary.** `robots.txt` and content signals are requests,
  not enforcement; here that is irrelevant because nothing is blocked.
- **No guarantee of being cited.** Assistants choose sources by their own
  ranking. The levers are the same as for search: clear, specific, accurate
  content, links from LinkedIn and GitHub, and time.
- **One more page to keep honest.** `/llms.txt` is built from data, so the
  only risk is its format; a test checks it.

## How we verify it

- `tests/discoverability.spec.ts`: `robots.txt` allows every named AI crawler and points
  to the sitemap; `/llms.txt` is served as plain text, starts with the name
  and links only to pages that exist.
- After publication: Cloudflare AI Crawl Control shows the crawlers as
  allowed; the AI agent log shows their visits per path.
