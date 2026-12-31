import { getEntry, type CollectionEntry } from 'astro:content';
import type { RouteKey } from '../i18n/ui';

export type Lab = CollectionEntry<'lab'>['data'];
export type LabTopic = Lab['topics'][number];
export type LabResult = LabTopic['results'][number];

/** The address of each topic's page. A topic without one does not compile. */
export const topicRoutes = {
  consent: 'labConsent',
  measurement: 'labMeasurement',
  ux: 'labUx',
  ai: 'labAi',
} as const satisfies Record<LabTopic['id'], RouteKey>;

export async function getLab(): Promise<Lab> {
  const entry = await getEntry('lab', 'main');
  if (!entry) throw new Error('src/content/lab.yaml must define the "main" entry.');
  return entry.data;
}
