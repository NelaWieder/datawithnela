-- Proof of consent (ADR-0003, CLAUDE.md section 6). One row per decision,
-- refusals included. There is deliberately no column for an IP address, a user
-- agent or any other browser detail: tests/consent-contract.test.ts fails if
-- one is added without updating the privacy policy.
CREATE TABLE consent_log (
  -- Random UUID created in the visitor's browser; pseudonymous, not an identity.
  consent_id     TEXT NOT NULL CHECK (length(consent_id) = 36),
  -- When the visitor decided, ISO 8601 in UTC (e.g. 2026-12-18T20:15:00.000Z).
  decided_at     TEXT NOT NULL CHECK (decided_at LIKE '____-__-__T__:__:__.___Z'),
  -- Privacy policy version and a hash of the banner text the visitor saw.
  policy_version TEXT NOT NULL,
  banner_hash    TEXT NOT NULL,
  statistics     TEXT NOT NULL CHECK (statistics IN ('granted', 'denied')),
  recordings     TEXT NOT NULL CHECK (recordings IN ('granted', 'denied')),
  lang           TEXT NOT NULL CHECK (lang IN ('pl', 'en')),
  action         TEXT NOT NULL CHECK (action IN ('first_choice', 'update', 'withdraw')),
  -- Idempotency: a retried request with the same decision is stored once.
  PRIMARY KEY (consent_id, decided_at)
) WITHOUT ROWID;

-- The daily retention job deletes rows by age.
CREATE INDEX consent_log_decided_at ON consent_log (decided_at);
