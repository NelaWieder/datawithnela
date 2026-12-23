import { getCollection } from 'astro:content';
import type { Lang } from '../i18n/ui';

export interface CurrentJob {
  title: string;
  company: string;
}

/** The role in src/content/experience.yaml that has not ended, if there is one. */
export async function currentJob(lang: Lang): Promise<CurrentJob | undefined> {
  for (const { data } of await getCollection('experience')) {
    const role = data.roles.find(({ end }) => end === null);
    if (role) return { title: role.title[lang], company: data.companyShort ?? data.company };
  }
  return undefined;
}
