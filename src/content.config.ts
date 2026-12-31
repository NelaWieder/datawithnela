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

/** A short name by which a CV document picks an entry, such as "usability". */
const reference = z.string().regex(/^[a-z][a-z0-9-]*$/);

/** Year and month, e.g. "2023-09". Day precision would be false accuracy on a CV. */
const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Expected YYYY-MM');

/**
 * How a job appears on the CV page, on screen and when a visitor prints it:
 * - full: the first highlights are open, the rest one click away,
 * - short: every highlight sits in the expandable block,
 * - hidden: shown on screen only.
 * The downloadable PDF is a separate document (src/cv/, ADR-0015).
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
      competencies: z.array(z.object({ id: reference, area: localized, items: localized })).min(1),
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
    // A shorter summary for the CV document, where the page has little room.
    printSummary: localized.optional(),
    highlights: z.array(
      localized.extend({
        id: reference,
        // The label opens the bullet in bold in the CV document.
        label: localized.optional(),
        // The same fact in fewer words, for the CV document.
        short: localized.optional(),
      }),
    ),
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
      // Shown on the closed card: what was mine and what came of it.
      role: localized,
      result: localized,
      approach: z.array(localized).min(2),
      outcome: localized,
      // Two or three sentences for the PDF and llms.txt, where space is limited.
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
    issuer: localized,
    issued: yearMonth,
    expires: yearMonth.optional(),
    credentialId: z.string().optional(),
    // Featured certificates are always visible on the page; the rest sit in the expandable list.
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

/** The topics of the Lab, each with a page of its own (ADR-0016). */
const labTopic = z.enum(['consent', 'measurement', 'ux', 'ai']);

/** What was wrong, what was done about it and what came of it. */
const labResult = z.strictObject({
  /** Left out when there is nothing to compare with. */
  before: localized.optional(),
  after: localized,
  /** What the figure in `after` counts. */
  unit: localized,
  title: localized,
  problem: localized,
  action: localized,
  outcome: localized,
});

const labStep = z.object({ title: localized, text: localized });

const lab = defineCollection({
  loader: file('src/content/lab.yaml'),
  schema: z.object({
    title: localized,
    description: localized,
    lead: localized,
    tagline: localized,
    /** What the Lab will cover next, shown under the topics. */
    next: localized,
    // One page per topic; src/lib/lab-topics.ts gives each one its address.
    topics: z
      .array(
        z.strictObject({
          id: labTopic,
          name: localized,
          /** For the menu on a phone. */
          shortName: localized,
          description: localized,
          /** The first one is the title of the page and the card on the start page. */
          results: z.tuple([labResult, labResult, labResult]),
        }),
      )
      .length(labTopic.options.length),
    facts: z.object({ beforeConsent: localized, consents: localized }),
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
    /** The Lab as a project in the CV document. */
    printProject: z.object({ title: localized, summary: localized }),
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
 * The Lab renders them directly, so the published reasoning is the same file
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
    // The Lab topic that shows the record; technical records without one stay in the repository.
    topic: labTopic.optional(),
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
    // The whole text in a few labelled sentences, for a reader in a hurry.
    brief: z
      .array(z.strictObject({ label: z.string().trim().min(1), text: z.string().trim().min(1) }))
      .length(3)
      .optional(),
  }),
});

/**
 * CV documents: the base version that people download from the site, and private
 * versions for single job offers in cv-private/, which Git ignores (ADR-0015).
 * Each one only chooses and orders facts by id; src/cv/select.ts fails the build
 * on an id that does not exist.
 */
const cv = defineCollection({
  loader: glob({
    pattern: ['src/content/cv/*.yaml', 'cv-private/*.yaml'],
    base: '.',
    generateId: ({ entry }) => entry.replace(/^.*\//, '').replace(/\.yaml$/, ''),
  }),
  schema: z.strictObject({
    headline: localized,
    summary: localized,
    qualifications: z.array(z.strictObject({ label: localized, text: localized })).max(6),
    sections: z.array(
      z.enum([
        'experience',
        'projects',
        'competencies',
        'principles',
        'education',
        'certificates',
        'languages',
        'interests',
      ]),
    ),
    experience: z.record(reference, z.array(reference)),
    projects: z.array(reference),
    competencies: z.array(reference),
    certificates: z.array(reference),
    principles: z.array(z.strictObject({ title: localized, text: localized })),
    interests: localized.optional(),
    /** Languages whose document shows the photo. */
    photo: z.array(z.enum(['pl', 'en'])),
    /** For private versions only: the base CV is public, so it has no phone number. */
    phone: z.string().optional(),
    /** For offers that ask for a consent clause; Polish law does not require one. */
    consentClause: localized.optional(),
  }),
});

export const collections = {
  cv,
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
