-- Daily write budget of the counters (ADR-0009). D1's free plan allows a
-- fixed number of writes a day for the whole database; the AI agent log and
-- the first-party statistics each take at most their share, so the consent
-- records always have room. One row per day and counter; old days are deleted
-- by the cron job.
CREATE TABLE write_budget (
  -- UTC day, YYYY-MM-DD.
  day    TEXT NOT NULL CHECK (day LIKE '____-__-__'),
  -- The counter: agent_visits or site_events.
  scope  TEXT NOT NULL CHECK (scope IN ('agent_visits', 'site_events')),
  writes INTEGER NOT NULL CHECK (writes > 0),
  PRIMARY KEY (day, scope)
) WITHOUT ROWID;
