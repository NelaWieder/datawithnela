---
id: '0007'
title: 'An AI agent log that never records people'
summary: 'The site counts how often AI agents such as ChatGPT or Claude read each page, as daily totals per bot. Requests from people are recognised in memory and dropped, so nothing about a visitor is ever written.'
status: proposed
date: 2026-12-18
featured: false
---

# ADR-0007: An AI agent log that never records people

## Context

More and more people meet a CV through an AI assistant instead of a search
results page: the assistant fetches the page and summarises it. Google
Analytics does not see these visits, because agents do not run JavaScript, and
it should not: GA4 runs only after a person's consent (ADR-0002). The question
this Lab wants to answer is still a product question: which pages do AI
agents read, how often, and does it change after a page is updated?

Conditions set before the design (CLAUDE.md, section 7):

1. Requests from people are recognised in memory and dropped. Nothing about
   them is written, not even a counter.
2. No IP address and no raw user agent are stored, for bots either.
3. Paths are stored without their query string, which can carry personal
   data (for example an e-mail address in a link someone shared).

## Decision

- The Worker runs first for every page (`run_worker_first: ["/*", "!/_astro/*"]`)
  and passes it through from static assets unchanged. Content-hashed build
  files never reach it.
- It compares the `User-Agent` header with a list of known product tokens
  (`worker/agents.ts`, based on Cloudflare's AI Crawl Control bot reference),
  in AI crawlers, AI search, AI assistants and classic search engines for
  comparison.
- For a known bot, after the response is sent, it adds one to a daily counter
  in D1: `day`, `agent` (the token, e.g. `GPTBot`), `path` without query
  string, `hits`. Every path that did not return a page is counted as
  `(not found)`, so bots probing made-up URLs add one row a day, not
  thousands.
- For every other request nothing happens after the response.
- A failed write is dropped. The page never waits for or depends on D1.
- Counts are deleted after 25 months, enough to compare the same month across
  two years.
- Cloudflare AI Crawl Control (free) is the complement: it verifies bots by
  their network, which a user agent cannot.

## Alternatives considered

| Option                                   | Why not                                                                                       |
| :--------------------------------------- | :-------------------------------------------------------------------------------------------- |
| Only Cloudflare AI Crawl Control         | Verified, but the data stays in a dashboard; the Lab cannot query or publish it               |
| Store each bot request with a timestamp  | More detail than the question needs; daily totals answer it                                   |
| Store the user agent and classify later  | A raw user agent of a person is exactly what condition 2 rules out                            |
| Log in GA4 with the Measurement Protocol | Sends server-side data about requests to Google without consent; contradicts ADR-0002         |
| Worker Analytics Engine instead of D1    | A good fit for counters, but a second data store to explain; D1 already holds the consent log |

## Consequences and trade-offs

- **Claimed, not verified, identity.** Anyone can send `GPTBot` in a user
  agent. For a personal site the counts are indicative; AI Crawl Control shows
  verified traffic next to them on the Lab.
- **Free plan limits.** Every page request now runs the Worker: 100,000
  requests a day on Workers Free, after which page requests get HTTP 429
  instead of the page. The site's traffic is several orders of magnitude
  lower. If that ever changes, the fix is one line: restore
  `run_worker_first` to `["/", "/api/*"]`.
- **Shared write budget.** Each bot request is one D1 write, from the same
  100,000 a day as the consent log. A bot flood could use them up; consent
  then still works (fail-open, ADR-0003) and the WAF or AI Crawl Control can
  block the bot.
- **Personal data and consent.** The user agent is read for every request,
  people's included, but only compared with a list in memory and never
  stored. Assistant fetches such as `ChatGPT-User` come from the operator's
  servers, not from a person's device. The table holds no data about any
  person, so the privacy policy needs no new purpose; whether to mention the
  log there for transparency is an open question for review.
- **The list ages.** New agents appear every few months. The list is data in
  one file, with a test that no token can be mistaken for another.

## How we verify it

- `worker/agents.test.ts`: a browser's request writes nothing; a bot's request
  is served unchanged and counted without its query string; missing pages are
  counted as `(not found)`; a failed write does not break the page; tokens are
  matched as whole words.
- `tests/agent-log-contract.test.ts`: the D1 table has exactly `day`, `agent`,
  `path`, `hits`, and no column that could hold an IP address, a user agent, a
  query string or a timestamp.
- Locally with `wrangler dev`: requests with a browser user agent leave the
  table empty, and the security headers from `public/_headers` are still
  present on pages the Worker passes through.
