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
      pl: 'Zapamiętują Twoją decyzję o zgodzie oraz wybrany motyw. Są zawsze aktywne, bo bez nich strona nie zapamiętałaby wyboru.',
      en: 'Remember your consent decision and the theme you chose. Always active, because without them the site could not remember your choice.',
    },
  },
  {
    id: 'statistics',
    name: { pl: 'Statystyki', en: 'Statistics' },
    description: {
      pl: 'Google Analytics 4 mierzy, które sekcje strony są czytane, bez reklam i profilowania. Google przetwarza dane w moim imieniu jako podmiot przetwarzający, a pliki cookie _ga są przechowywane 13 miesięcy. Bez tej zgody strona nie łączy się z Google.',
      en: 'Google Analytics 4 measures which sections of the site are read, with no advertising or profiling. Google processes the data on my behalf as a processor, and the _ga cookies are kept for 13 months. Without this consent the site does not connect to Google.',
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
  title: { pl: 'Dbam o Twoją prywatność', en: 'Your privacy comes first' },
  body: {
    pl: 'Za Twoją zgodą korzystam z Google Analytics 4, żeby sprawdzić, które części strony są najczęściej czytane. Dane nie służą do reklam ani profilowania. Do czasu Twojej decyzji żadne narzędzie analityczne nie jest uruchamiane, a odmowa nie ogranicza działania strony.',
    en: 'With your consent, I use Google Analytics 4 to see which parts of this site are read most. The data is not used for advertising or profiling. No analytics tool runs until you decide, and declining does not limit the site in any way.',
  },
  acceptAll: { pl: 'Akceptuj wszystkie', en: 'Accept all' },
  rejectAll: { pl: 'Odrzuć wszystkie', en: 'Reject all' },
  settings: { pl: 'Ustawienia', en: 'Settings' },
  save: { pl: 'Zapisz wybór', en: 'Save my choice' },
  details: {
    pl: 'Pełna lista zapisów w urządzeniu znajduje się w polityce prywatności.',
    en: 'The full list of what is stored on your device is in the privacy policy.',
  },
  browser: {
    pl: 'Zapisy w urządzeniu możesz również blokować lub usuwać w ustawieniach przeglądarki.',
    en: 'You can also block or delete what is stored on your device in your browser settings.',
  },
  withdraw: {
    pl: 'Decyzję możesz zmienić lub wycofać w każdej chwili w „Ustawieniach prywatności” w stopce strony.',
    en: 'You can change or withdraw your decision at any time under “Privacy settings” in the footer.',
  },
} as const satisfies Record<string, Localized>;
