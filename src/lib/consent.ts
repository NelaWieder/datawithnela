/**
 * The visitor's consent decision: stored in the browser, applied at once, and
 * sent to /api/consent as proof (ADR-0003).
 *
 * Fail-open for the visitor, fail-closed for data: the choice takes effect
 * before the server is asked, a refusal never waits for the network, and
 * without a valid decision nothing analytical loads.
 */
import type { ConsentRecord } from '../../worker/consent';

/** The single localStorage key of the consent banner (listed in vendors.ts). */
export const CONSENT_STORAGE_KEY = 'consent';

/**
 * Sent on the document after a decision and again once its proof was sent or
 * failed; `detail` is the StoredConsent. Only for parts of this page, such as
 * the status card in the Lab.
 */
export const CONSENT_EVENT = 'consent:change';

/**
 * Whether the proof of this decision reached the server: "sent", "pending"
 * (the first attempt failed; retried once on the next page view) or "failed"
 * (the retry failed too; the gap is a documented risk, ADR-0003).
 */
export type SyncStatus = 'sent' | 'pending' | 'failed';

export interface StoredConsent {
  consentId: string;
  decidedAt: string;
  policyVersion: string;
  bannerHash: string;
  preferences: boolean;
  statistics: boolean;
  recordings: boolean;
  lang: 'pl' | 'en';
  action: ConsentRecord['action'];
  method: ConsentRecord['method'];
  siteVersion: string;
  sync: SyncStatus;
}

export interface ConsentContext {
  policyVersion: string;
  bannerHash: string;
  siteVersion: string;
  lang: 'pl' | 'en';
  maxAgeDays: number;
}

const API_TIMEOUT_MS = 5000;

function isStoredConsent(value: unknown): value is StoredConsent {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.consentId === 'string' &&
    typeof record.decidedAt === 'string' &&
    typeof record.policyVersion === 'string' &&
    typeof record.bannerHash === 'string' &&
    typeof record.preferences === 'boolean' &&
    typeof record.statistics === 'boolean' &&
    typeof record.recordings === 'boolean' &&
    typeof record.siteVersion === 'string' &&
    typeof record.method === 'string' &&
    (record.sync === 'sent' || record.sync === 'pending' || record.sync === 'failed')
  );
}

export function readConsent(): StoredConsent | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isStoredConsent(parsed) ? parsed : null;
  } catch {
    // Storage blocked or corrupted: treat as no decision, so nothing loads.
    return null;
  }
}

function writeConsent(consent: StoredConsent): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Storage blocked: the choice still applies to this page view.
  }
}

function major(version: string): number {
  return Number(version.split('.')[0]);
}

/**
 * A decision stays valid for maxAgeDays and until the policy gets a new major
 * version, which means a change in what is processed (CLAUDE.md, section 6).
 */
export function isCurrent(
  consent: StoredConsent,
  context: Pick<ConsentContext, 'policyVersion' | 'maxAgeDays'>,
  now = Date.now(),
): boolean {
  const age = now - new Date(consent.decidedAt).getTime();
  return (
    major(consent.policyVersion) === major(context.policyVersion) &&
    age >= 0 &&
    age < context.maxAgeDays * 24 * 60 * 60 * 1000
  );
}

function toRecord(consent: StoredConsent): ConsentRecord {
  return {
    consent_id: consent.consentId,
    decided_at: consent.decidedAt,
    policy_version: consent.policyVersion,
    banner_hash: consent.bannerHash,
    site_version: consent.siteVersion,
    method: consent.method,
    preferences: consent.preferences ? 'granted' : 'denied',
    statistics: consent.statistics ? 'granted' : 'denied',
    recordings: consent.recordings ? 'granted' : 'denied',
    lang: consent.lang,
    action: consent.action,
  };
}

async function send(consent: StoredConsent): Promise<boolean> {
  try {
    const response = await fetch('/api/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toRecord(consent)),
      // The request survives navigation, e.g. a click on a link right after the choice.
      keepalive: true,
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    return response.status === 204;
  } catch {
    return false;
  }
}

async function sendAndRecord(
  consent: StoredConsent,
  onFailure: SyncStatus,
): Promise<StoredConsent> {
  const sync: SyncStatus = (await send(consent)) ? 'sent' : onFailure;
  const updated = { ...consent, sync };
  // Store the result only if no newer decision was made in the meantime.
  if (readConsent()?.decidedAt === consent.decidedAt) writeConsent(updated);
  return updated;
}

/** The visitor's choice for each optional category. */
export interface Choices {
  preferences: boolean;
  statistics: boolean;
  recordings: boolean;
}

/**
 * Records a new decision and returns it immediately; the proof is sent in the
 * background. The caller applies the decision without waiting for the server.
 */
export function decide(
  choices: Choices,
  method: ConsentRecord['method'],
  context: ConsentContext,
): { consent: StoredConsent; synced: Promise<StoredConsent> } {
  const previous = readConsent();
  const hadValidDecision = previous !== null && isCurrent(previous, context);
  const action: ConsentRecord['action'] = !hadValidDecision
    ? 'first_choice'
    : (['preferences', 'statistics', 'recordings'] as const).some(
          (category) => previous[category] && !choices[category],
        )
      ? 'withdraw'
      : 'update';

  const consent: StoredConsent = {
    // The same identifier for every decision of this browser, so the visitor
    // can refer to one ID for the whole history of their choices.
    consentId: previous?.consentId ?? crypto.randomUUID(),
    decidedAt: new Date().toISOString(),
    policyVersion: context.policyVersion,
    bannerHash: context.bannerHash,
    ...choices,
    lang: context.lang,
    action,
    method,
    siteVersion: context.siteVersion,
    sync: 'pending',
  };
  writeConsent(consent);
  return { consent, synced: sendAndRecord(consent, 'pending') };
}

/** The single retry of a record whose first attempt failed (ADR-0003). */
export function retryPending(): Promise<StoredConsent> | null {
  const consent = readConsent();
  if (consent?.sync !== 'pending') return null;
  return sendAndRecord(consent, 'failed');
}
