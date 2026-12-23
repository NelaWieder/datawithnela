import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Every piece of visible text exists in both languages, side by side.
 * An empty or missing translation fails the build, so the two language
 * versions of the site can never drift apart. The object is strict: an
 * unexpected key (for example a YAML typo that splits one value into two)
 * is an error instead of being silently dropped.
 */
const localized = z.strictObject({
  pl: z.string().trim().min(1),
  en: z.string().trim().min(1),
});

/** Year and month, e.g. "2023-09". Day precision would be false accuracy on a CV. */
const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Expected YYYY-MM');

/**
 * How an entry appears in the generated PDF (see CLAUDE.md, section 9):
 * - full: printed with all details,
 * - short: printed without the expandable details,
 * - hidden: shown on the website only.
 */
const print = z.enum(['full', 'short', 'hidden']);

const profile = defineCollection({
  loader: file('src/content/profile.yaml'),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      headline: localized,
      tagline: localized,
      /** One sentence under the name on the CV page: what the work is about. */
      lead: localized,
      location: localized,
      email: z.email(),
      linkedin: z.url(),
      portrait: image(),
      portraitAlt: localized,
      languages: z.array(z.object({ name: localized, level: localized })).min(1),
      about: z.array(localized).min(1),
      aboutShort: localized,
      competencies: z.array(z.object({ area: localized, items: localized })).min(1),
      /** Up to three short facts under the hero, each a figure and what it counts. */
      facts: z
        .array(z.object({ value: localized, label: localized }))
        .min(1)
        .max(3),
    }),
});

const experience = defineCollection({
  loader: file('src/content/experience.yaml'),
  schema: z.object({
    order: z.number().int(),
    company: z.string(),
    /** Short company name for the line under the name on a phone. */
    companyShort: z.string().optional(),
    roles: z
      .array(
        z.object({
          title: localized,
          employment: localized,
          start: yearMonth,
          // null means "present".
          end: yearMonth.nullable(),
        }),
      )
      .min(1),
    summary: localized,
    highlights: z.array(localized),
    print,
  }),
});

const projects = defineCollection({
  loader: file('src/content/projects.yaml'),
  schema: ({ image }) =>
    z.object({
      order: z.number().int(),
      title: localized,
      context: localized,
      question: localized,
      approach: localized,
      outcome: localized,
      // Two or three sentences for the PDF, where space is limited.
      printSummary: localized,
      tools: z.array(z.string()).min(1),
      gallery: z
        .array(
          z.object({
            src: image(),
            alt: localized,
            caption: localized,
          }),
        )
        .optional(),
    }),
});

const education = defineCollection({
  loader: file('src/content/education.yaml'),
  schema: z.object({
    order: z.number().int(),
    institution: localized,
    programme: localized,
    level: localized,
    start: yearMonth,
    end: yearMonth,
    note: localized.optional(),
  }),
});

const certificates = defineCollection({
  loader: file('src/content/certificates.yaml'),
  schema: z.object({
    name: localized,
    issuer: z.string(),
    issued: yearMonth,
    expires: yearMonth.optional(),
    credentialId: z.string().optional(),
    // Featured certificates are always visible and printed; the rest sit in the expandable list.
    featured: z.boolean(),
  }),
});

const recommendations = defineCollection({
  loader: file('src/content/recommendations.yaml'),
  schema: z.object({
    order: z.number().int(),
    // Authors are described only by a general working relationship, such as "manager",
    // without names, job titles or employers (see CLAUDE.md, section 8).
    relation: localized,
    date: yearMonth,
    // The originals are written in Polish; the English version is a translation and is labelled so.
    quote: localized,
    featured: z.boolean(),
  }),
});

const labStep = z.object({ title: localized, text: localized });

const lab = defineCollection({
  loader: file('src/content/lab.yaml'),
  schema: z.object({
    title: localized,
    description: localized,
    // The first paragraph opens the page, the second introduces the decisions.
    intro: z.tuple([localized, localized]),
    hero: z.object({
      tagline: localized,
      facts: z.object({ beforeConsent: localized, consents: localized, decisions: localized }),
    }),
    flow: z.object({
      title: localized,
      enter: labStep,
      choice: labStep,
      refused: labStep,
      accepted: labStep,
      proof: labStep,
    }),
    /** Shown on the CV page, under the projects. */
    teaser: z.object({ title: localized, text: localized, link: localized }),
  }),
});

/**
 * A policy text that can depend on the data: `consent` shows it only once some
 * purpose in src/data/processing.ts relies on consent, `no-consent` only until
 * then. This keeps sentences such as "the site shows no cookie banner" true.
 */
const policyText = localized.extend({
  onlyIf: z.enum(['consent', 'no-consent']).optional(),
});

const privacy = defineCollection({
  loader: file('src/content/privacy.yaml'),
  schema: z.object({
    title: localized,
    description: localized,
    sections: z
      .array(
        z
          .strictObject({
            id: z.string().regex(/^[a-z-]+$/),
            heading: localized,
            items: z.array(policyText).min(1).optional(),
            paragraphs: z.array(policyText).min(1).optional(),
            // Rendered from src/data/ after the section's own texts.
            table: z.enum(['activities', 'storage', 'recipients', 'history']).optional(),
          })
          .refine((section) => section.items ?? section.paragraphs ?? section.table, {
            error: 'A section needs items, paragraphs or a table.',
          }),
      )
      .min(1),
  }),
});

/**
 * Architecture Decision Records, one Markdown file per language in docs/adr/{pl,en}/.
 * The Lab page renders them directly, so the published reasoning is the same file
 * that is reviewed in pull requests.
 */
const adr = defineCollection({
  loader: glob({ pattern: '*/[0-9][0-9][0-9][0-9]-*.md', base: 'docs/adr' }),
  schema: z.strictObject({
    id: z.string().regex(/^\d{4}$/),
    title: z.string().trim().min(1),
    // One sentence for a non-technical reader, shown above the full record.
    summary: z.string().trim().min(1),
    status: z.enum(['proposed', 'accepted', 'superseded', 'deprecated']),
    date: z.coerce.date(),
    // Featured records are presented on the Lab page; technical ones stay in the repository.
    featured: z.boolean(),
  }),
});

/**
 * Longer Lab texts (the consent case study, how I used AI), one Markdown file per
 * language in docs/lab/{pl,en}/. Like ADRs, the page renders the same file that is
 * reviewed in pull requests.
 */
const labArticles = defineCollection({
  loader: glob({ pattern: '*/[a-z]*.md', base: 'docs/lab' }),
  schema: z.strictObject({
    title: z.string().trim().min(1),
    // One sentence shown before the full text.
    summary: z.string().trim().min(1),
  }),
});

export const collections = {
  profile,
  experience,
  projects,
  education,
  certificates,
  recommendations,
  lab,
  privacy,
  adr,
  labArticles,
};
