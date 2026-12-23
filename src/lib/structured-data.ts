import type { Lang } from '../i18n/ui';

/**
 * Structured data (JSON-LD) for search engines, built from the same profile data
 * as the visible page (CLAUDE.md, section 7a). One graph per page: the site, the
 * person, and the page itself, linked by @id so search engines read them as one
 * entity instead of three unrelated ones.
 * https://developers.google.com/search/docs/appearance/structured-data/profile-page
 */
export interface StructuredDataInput {
  lang: Lang;
  site: URL;
  /** The page's canonical URL; undefined on pages that are not indexed (404). */
  url: URL | undefined;
  title: string;
  description: string;
  /** The CV page is a profile page; the Lab and the privacy policy are ordinary pages. */
  isProfilePage: boolean;
  person: {
    name: string;
    /** Left out when no role is open. */
    jobTitle: string | undefined;
    email: string;
    image: URL;
    locality: string;
    languages: string[];
    /** One sentence for AI answers and knowledge panels: who this is and what she does. */
    description: string;
    /** Skill areas from the CV's competencies, in the page's language. */
    knowsAbout: string[];
    /** Profiles elsewhere that belong to the same person (LinkedIn, GitHub). */
    sameAs: string[];
    alumniOf: string[];
  };
}

export function structuredData(input: StructuredDataInput): Record<string, unknown> | null {
  if (!input.url) return null;
  const { site, person } = input;
  const personId = new URL('/#person', site).href;
  const websiteId = new URL('/#website', site).href;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: site.href,
        name: person.name,
        inLanguage: ['pl', 'en'],
        publisher: { '@id': personId },
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: person.name,
        url: site.href,
        jobTitle: person.jobTitle,
        description: person.description,
        email: `mailto:${person.email}`,
        image: person.image.href,
        sameAs: person.sameAs,
        knowsAbout: person.knowsAbout,
        alumniOf: person.alumniOf.map((name) => ({ '@type': 'EducationalOrganization', name })),
        address: {
          '@type': 'PostalAddress',
          addressLocality: person.locality,
          addressCountry: 'PL',
        },
        knowsLanguage: person.languages,
      },
      {
        '@type': input.isProfilePage ? 'ProfilePage' : 'WebPage',
        '@id': input.url.href,
        url: input.url.href,
        name: input.title,
        description: input.description,
        inLanguage: input.lang,
        isPartOf: { '@id': websiteId },
        ...(input.isProfilePage
          ? { mainEntity: { '@id': personId } }
          : { about: { '@id': personId } }),
      },
    ],
  };
}
