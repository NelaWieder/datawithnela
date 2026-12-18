/**
 * Prints the fingerprints of the current privacy policy content, for a new
 * entry in policyHistory (src/data/consent-config.ts), and says whether the
 * change needs a major or a minor version. Run: `npm run policy:fingerprint`.
 */
import { policy } from '../src/data/consent-config.ts';
import { contentFingerprint, structureFingerprint } from '../src/lib/policy-fingerprint.ts';

const structure = structureFingerprint();
const content = contentFingerprint();

if (structure === policy.fingerprint.structure && content === policy.fingerprint.content) {
  console.log(`No change: version ${policy.version} matches the current content.`);
} else {
  const level = structure === policy.fingerprint.structure ? 'minor' : 'major';
  console.log(`The policy changed since version ${policy.version}: add a new ${level} version.`);
}
console.log(`fingerprint: { structure: '${structure}', content: '${content}' }`);
