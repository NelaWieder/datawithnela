import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { processingActivities } from '../data/processing.ts';
import { deviceStorage, vendors } from '../data/vendors.ts';

/**
 * Fingerprints of the privacy policy content, used to enforce versioning
 * (see PolicyVersion in src/data/consent-config.ts). Runs in Node only: in
 * tests and in `npm run policy:fingerprint`, never in the built site.
 */

const policyTexts = new URL('../content/privacy.yaml', import.meta.url);

function sha256(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);
}

/** What is processed, by whom, on which basis and where it is stored. */
export function structureFingerprint(): string {
  return sha256({
    vendors: vendors.map(({ id, role, domains }) => ({ id, role, domains })),
    storage: deviceStorage.map(({ key, type, vendor, category }) => ({
      key,
      type,
      vendor,
      category,
    })),
    activities: processingActivities.map(({ id, bases, consentCategory, recipients }) => ({
      id,
      bases: bases.map(({ basis }) => basis),
      consentCategory,
      recipients,
    })),
  });
}

/**
 * Every published word. YAML comments are left out, so editing a code comment
 * in the texts file does not require a new policy version.
 */
export function contentFingerprint(): string {
  const texts = readFileSync(policyTexts, 'utf8')
    .split('\n')
    .filter((line) => !/^\s*#/.test(line))
    .join('\n');
  return sha256({ vendors, deviceStorage, processingActivities, texts });
}
