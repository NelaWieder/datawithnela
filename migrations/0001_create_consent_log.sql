-- Proof of consent (ADR-0003, CLAUDE.md section 6). One row per decision,
-- refusals included. It answers who (a pseudonymous ID), when, what the visitor
-- was shown (policy version and banner hash), how they decided (method and the
-- code version of the banner) and what they chose, as Article 7(1) GDPR and
-- EDPB Guidelines 05/2020 (paragraph 108) require. There is deliberately no
-- column for an IP address, a user agent or any other browser detail:
-- tests/consent-contract.test.ts fails if one is added.
CREATE TABLE consent_log (
  -- Random UUID created in the visitor's browser; pseudonymous, not an identity.
  consent_id     TEXT NOT NULL CHECK (length(consent_id) = 36),
  -- When the visitor decided, by the browser's clock, ISO 8601 in UTC.
  decided_at     TEXT NOT NULL CHECK (decided_at LIKE '____-__-__T__:__:__.___Z'),
  -- When the server stored the record, by the server's clock. A browser clock
  -- can be wrong; this one cannot be set by the visitor.
  received_at    TEXT NOT NULL CHECK (received_at LIKE '____-__-__T__:__:__.___Z'),
  -- Privacy policy version and a hash of the banner text the visitor saw.
  -- docs/consent-banners/<banner_hash>.json keeps the exact text for each hash.
  policy_version TEXT NOT NULL,
  banner_hash    TEXT NOT NULL,
  -- Git commit of the site build: the public, timestamped code of the banner.
  site_version   TEXT NOT NULL CHECK (length(site_version) BETWEEN 7 AND 40),
  -- Which control the visitor used: accept all, reject all or saved settings.
  method         TEXT NOT NULL CHECK (method IN ('accept_all', 'reject_all', 'save_settings')),
  statistics     TEXT NOT NULL CHECK (statistics IN ('granted', 'denied')),
  recordings     TEXT NOT NULL CHECK (recordings IN ('granted', 'denied')),
  lang           TEXT NOT NULL CHECK (lang IN ('pl', 'en')),
  action         TEXT NOT NULL CHECK (action IN ('first_choice', 'update', 'withdraw')),
  -- Idempotency: a retried request with the same decision is stored once.
  PRIMARY KEY (consent_id, decided_at)
) WITHOUT ROWID;

-- The daily retention job deletes rows by age.
CREATE INDEX consent_log_decided_at ON consent_log (decided_at);
