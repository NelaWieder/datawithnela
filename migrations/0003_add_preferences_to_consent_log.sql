-- Preferences consent category (ADR-0008): whether the visitor allowed the
-- site to remember a theme they chose between visits. Rows written before this
-- category existed had no such choice, so they read as denied.
ALTER TABLE consent_log
  ADD COLUMN preferences TEXT NOT NULL DEFAULT 'denied' CHECK (preferences IN ('granted', 'denied'));
