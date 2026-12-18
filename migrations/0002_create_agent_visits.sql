-- AI agent log (ADR-0007, CLAUDE.md section 7). Daily request counts from
-- known bots, per page. Human traffic is never written. There is deliberately
-- no column for an IP address, a raw user agent or a time finer than a day:
-- tests/agent-log-contract.test.ts fails if one is added.
CREATE TABLE agent_visits (
  -- UTC day of the requests, YYYY-MM-DD.
  day   TEXT NOT NULL CHECK (day LIKE '____-__-__'),
  -- Bot family: the product token from worker/agents.ts, e.g. GPTBot.
  agent TEXT NOT NULL CHECK (length(agent) BETWEEN 2 AND 40),
  -- Path without query string; '(not found)' for every path that was not a page.
  path  TEXT NOT NULL CHECK (length(path) BETWEEN 1 AND 120),
  hits  INTEGER NOT NULL CHECK (hits > 0),
  PRIMARY KEY (day, agent, path)
) WITHOUT ROWID;
