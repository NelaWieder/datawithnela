import { getLabArticle } from './lab-articles';
import { splitStory, type StoryParts } from './lab-chapters';
import type { LabTopic } from './lab-topics';
import type { Lang } from '../i18n/ui';

export interface LabStory extends StoryParts {
  title: string;
  summary: string;
}

/** The story that opens a topic page: docs/lab/{pl,en}/<topic>-story.md. */
export async function getLabStory(topic: LabTopic['id'], lang: Lang): Promise<LabStory> {
  const { data, rendered } = await getLabArticle(`${topic}-story`, lang);
  return { title: data.title, summary: data.summary, ...splitStory(rendered?.html ?? '') };
}
