-- First-party statistics (ADR-0009, CLAUDE.md section 7). Daily event counts,
-- written only after consent to Statistics. There is deliberately no column
-- for a visitor identifier, an IP address, a user agent, a referrer or a time
-- finer than a day: tests/site-events-contract.test.ts fails if one is added.
CREATE TABLE site_events (
  -- UTC day of the events, YYYY-MM-DD.
  day    TEXT NOT NULL CHECK (day LIKE '____-__-__'),
  -- page_view or an event name from src/data/tracking-plan.ts.
  event  TEXT NOT NULL CHECK (length(event) BETWEEN 2 AND 40),
  -- One of the site's pages; '(other)' for anything else.
  path   TEXT NOT NULL CHECK (length(path) BETWEEN 1 AND 40),
  -- Parameters with a fixed list of values, as key=value pairs sorted by key
  -- and joined with '&'; empty when the event has none.
  detail TEXT NOT NULL CHECK (length(detail) <= 120),
  hits   INTEGER NOT NULL CHECK (hits > 0),
  PRIMARY KEY (day, event, path, detail)
) WITHOUT ROWID;
