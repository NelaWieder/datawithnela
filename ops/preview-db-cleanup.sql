-- Test data in the pull request preview database (ADR-0011) is kept for 30 days.
-- Run by .github/workflows/preview-cleanup.yml whenever a pull request closes.
DELETE FROM consent_log WHERE decided_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days');
DELETE FROM agent_visits WHERE day < date('now', '-30 days');
DELETE FROM site_events WHERE day < date('now', '-30 days');
DELETE FROM write_budget WHERE day < date('now', '-30 days');
