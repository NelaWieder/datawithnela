import { getCollection, type CollectionEntry } from 'astro:content';
import { languages, type Lang } from '../i18n/ui';

export type Adr = CollectionEntry<'adr'>;

/** The language folder of an ADR, taken from its path, e.g. "pl/0004-…" → "pl". */
function languageOf(entry: Adr): Lang {
  const folder = entry.id.split('/')[0];
  const lang = languages.find((candidate) => candidate === folder);
  if (!lang) throw new Error(`ADR "${entry.id}" must live in docs/adr/{${languages.join(',')}}/.`);
  return lang;
}

/**
 * Returns the ADRs of one language, sorted by number.
 *
 * Fails the build when a record exists in only one language, or when the two
 * versions disagree on status or on whether the record is featured, so the
 * Polish and English Lab pages can never tell different stories.
 */
export async function getAdrs(lang: Lang): Promise<Adr[]> {
  const entries = await getCollection('adr');
  const byNumber = new Map<string, Partial<Record<Lang, Adr>>>();

  for (const entry of entries) {
    const versions = byNumber.get(entry.data.id) ?? {};
    const entryLang = languageOf(entry);
    if (versions[entryLang]) {
      throw new Error(`ADR-${entry.data.id} is defined twice in docs/adr/${entryLang}/.`);
    }
    versions[entryLang] = entry;
    byNumber.set(entry.data.id, versions);
  }

  for (const [number, versions] of byNumber) {
    const [first, ...others] = languages.map((code) => versions[code]);
    if (!first || others.some((other) => !other)) {
      throw new Error(`ADR-${number} must exist in every language: ${languages.join(', ')}.`);
    }
    for (const other of others) {
      if (other?.data.status !== first.data.status || other.data.featured !== first.data.featured) {
        throw new Error(`ADR-${number}: status and featured must match across languages.`);
      }
    }
  }

  return entries
    .filter((entry) => languageOf(entry) === lang)
    .toSorted((a, b) => a.data.id.localeCompare(b.data.id));
}
