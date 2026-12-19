import { getEntry, type CollectionEntry } from 'astro:content';
import { languages, type Lang } from '../i18n/ui';

export type LabArticle = CollectionEntry<'labArticles'>;

/**
 * Returns one Lab article in the given language. Fails the build when the article
 * is missing in any language, so the Polish and English Lab pages always show the
 * same texts.
 */
export async function getLabArticle(name: string, lang: Lang): Promise<LabArticle> {
  for (const code of languages) {
    if (!(await getEntry('labArticles', `${code}/${name}`))) {
      throw new Error(
        `docs/lab/${code}/${name}.md is missing: every Lab article needs ${languages.join(', ')}.`,
      );
    }
  }
  const article = await getEntry('labArticles', `${lang}/${name}`);
  if (!article) throw new Error(`docs/lab/${lang}/${name}.md is missing.`);
  return article;
}
