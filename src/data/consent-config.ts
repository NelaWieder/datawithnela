import type { Lang } from '../i18n/ui';
import type { ConsentCategory } from './vendors';

type Localized = Record<Lang, string>;

/**
 * One published version of the privacy policy.
 *
 * Versions are MAJOR.MINOR. A major version changes what is processed: a new
 * purpose, recipient, device storage key, consent category, legal basis or
 * browser domain. A minor version changes only wording. From Release 2 a new
 * major version also asks every visitor for consent again (CLAUDE.md, section 6).
 *
 * The fingerprints tie a version to the exact policy content. tests/policy.test.ts
 * recomputes them and fails when the content changed without a new entry here,
 * or when a structural change came with only a minor version.
 * `npm run policy:fingerprint` prints the values for a new entry.
 */
export interface PolicyVersion {
  version: `${number}.${number}`;
  /** Date this version took effect (YYYY-MM-DD). */
  effective: string;
  /** What changed, in plain language, shown in the policy's change history. */
  changes: Localized;
  fingerprint: {
    /** What is processed, by whom and on which basis. */
    structure: string;
    /** Every published word, structure included. */
    content: string;
  };
}

/** Newest first. Never edit a published entry: add a new one on top. */
export const policyHistory: readonly [PolicyVersion, ...PolicyVersion[]] = [
  {
    version: '2.1',
    effective: '2026-12-19',
    changes: {
      pl: 'Opis dziennika agentów AI: dzienne sumy wizyt botów, bez zapisu czegokolwiek o ludziach.',
      en: 'A description of the AI agent log: daily totals of bot visits, with nothing stored about people.',
    },
    fingerprint: {
      structure: '7384894284b2b374',
      content: '4fbfe58d5f4c85ea',
    },
  },
  {
    version: '2.0',
    effective: '2026-12-18',
    changes: {
      pl: 'Baner zgody, Google Analytics 4 tylko po zgodzie na Statystyki i zapis dowodu decyzji o zgodzie bez adresu IP.',
      en: 'A consent banner, Google Analytics 4 only after consent to Statistics, and a record of each consent decision without the IP address.',
    },
    fingerprint: {
      structure: '7384894284b2b374',
      content: 'ac2fb4079be99ab4',
    },
  },
  {
    version: '1.0',
    effective: '2026-12-18',
    changes: {
      pl: 'Pierwsza wersja polityki.',
      en: 'First version of the policy.',
    },
    fingerprint: {
      structure: '75e5d335a91c7d20',
      content: '69f871fe4b848195',
    },
  },
];

/** The version in force. */
export const policy = policyHistory[0];

/**
 * A decision (also a refusal) older than this is asked for again: 6 months,
 * the CNIL good practice (CLAUDE.md, section 6).
 */
export const CONSENT_MAX_AGE_DAYS = 182;

export interface CategorySpec {
  id: ConsentCategory;
  name: Localized;
  /** One sentence shown next to the switch. */
  description: Localized;
}

/**
 * Categories the banner offers, in display order. Necessary is always on.
 * Session recordings (ADR-0001) join the list only once a tool for them is
 * chosen; offering a switch for nothing would not be honest.
 */
export const consentCategories = [
  {
    id: 'necessary',
    name: { pl: 'Niezbędne', en: 'Necessary' },
    description: {
      pl: 'Zapamiętują Twój wybór dotyczący zgody i motyw, jeśli go zmienisz. Zawsze włączone.',
      en: 'Remember your consent choice and the theme, if you change it. Always on.',
    },
  },
  {
    id: 'statistics',
    name: { pl: 'Statystyki', en: 'Statistics' },
    description: {
      pl: 'Google Analytics 4 pokazuje mi, które części strony są czytane, bez reklam i bez profilowania. Dane trafiają do Google jako podmiotu przetwarzającego, a cookies _ga działają 13 miesięcy. Bez tej zgody strona nie łączy się z Google.',
      en: 'Google Analytics 4 shows me which parts of the site are read, with no advertising and no profiling. Google receives the data as a processor, and the _ga cookies last 13 months. Without this consent the site does not connect to Google.',
    },
  },
] as const satisfies readonly CategorySpec[];

/** Categories the visitor decides on (all except necessary). */
export type OptionalCategory = Exclude<(typeof consentCategories)[number]['id'], 'necessary'>;

/**
 * Every word of the banner. Its hash goes into each consent record
 * (banner_hash), so a record proves which text the visitor saw.
 */
export const bannerTexts = {
  title: { pl: 'Prywatność na tej stronie', en: 'Privacy on this site' },
  body: {
    pl: 'Chcę wiedzieć, które części strony są dla Ciebie przydatne. Za Twoją zgodą użyję do tego Google Analytics 4. Dopóki nie wybierzesz, nic się nie włącza. Bez zgody strona działa tak samo i nie łączy się z Google.',
    en: 'I would like to know which parts of the site are useful to you. With your consent, I will use Google Analytics 4 for that. Until you choose, nothing is switched on. Without consent, the site works the same and does not connect to Google.',
  },
  acceptAll: { pl: 'Akceptuj wszystkie', en: 'Accept all' },
  rejectAll: { pl: 'Odrzuć wszystkie', en: 'Reject all' },
  settings: { pl: 'Ustawienia', en: 'Settings' },
  save: { pl: 'Zapisz wybór', en: 'Save my choice' },
  details: {
    pl: 'Szczegóły, w tym lista wszystkich zapisów w urządzeniu, są w polityce prywatności.',
    en: 'Details, including a list of everything stored on your device, are in the privacy policy.',
  },
  browser: {
    pl: 'Zapisy w urządzeniu możesz też zablokować albo usunąć w ustawieniach przeglądarki.',
    en: 'You can also block or delete what is stored on your device in your browser settings.',
  },
  withdraw: {
    pl: 'Zgodę możesz zmienić albo wycofać w każdej chwili przez link „Ustawienia prywatności” w stopce.',
    en: 'You can change or withdraw your consent at any time through the “Privacy settings” link in the footer.',
  },
} as const satisfies Record<string, Localized>;
