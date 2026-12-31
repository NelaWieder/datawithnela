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
    version: '3.1',
    effective: '2027-01-01',
    changes: {
      pl: 'Doprecyzowany skrót: jeśli przełączysz motyw przed decyzją w banerze, strona zapamięta go na czas wizyty. Tabela zapisów mówiła o tym już wcześniej. Sposób przetwarzania się nie zmienił.',
      en: 'A more precise summary: if you switch the theme before deciding in the banner, the site keeps it for the visit. The storage table already said so. What is processed has not changed.',
    },
    fingerprint: {
      structure: '48abafe8435ac986',
      content: 'd0220fab66e41852',
    },
  },
  {
    version: '3.0',
    effective: '2026-12-27',
    changes: {
      pl: 'Statystyki obejmują też szybkość strony: po zgodzie na Statystyki Google Analytics 4 dostaje czas wczytania, czas reakcji na kliknięcie i stabilność układu. Kopia zdarzeń z Google Analytics trafia raz dziennie do mojej bazy BigQuery w UE, gdzie wygasa po 60 dniach. To nowy cel i nowy odbiorca danych, więc strona ponownie pyta o zgodę.',
      en: 'Statistics now also cover the speed of the site: after consent to Statistics, Google Analytics 4 receives the loading time, the reaction time to a click and the layout stability. A copy of the Google Analytics events goes once a day to my BigQuery database in the EU, where it expires after 60 days. This is a new purpose and a new recipient, so the site asks for consent again.',
    },
    fingerprint: {
      structure: '48abafe8435ac986',
      content: '5f1149a270c58d25',
    },
  },
  {
    version: '2.1',
    effective: '2026-12-22',
    changes: {
      pl: 'Doprecyzowany opis zapamiętywania motywu: do zapisu w przeglądarce nikt inny nie ma dostępu, a informacja o motywie trafia do statystyk tylko po osobnej zgodzie na Statystyki. Sposób przetwarzania się nie zmienił.',
      en: 'A clearer description of remembering the theme: nobody else has access to the record in the browser, and the theme is included in statistics only after separate consent to Statistics. What is processed has not changed.',
    },
    fingerprint: {
      structure: '539192b8eb654a6e',
      content: 'b4f026e09102c399',
    },
  },
  {
    version: '2.0',
    effective: '2026-12-18',
    changes: {
      pl: 'Baner zgody, Google Analytics 4 tylko po zgodzie na Statystyki, nagrania sesji Mouseflow tylko po osobnej zgodzie, zapamiętanie motywu między wizytami po zgodzie na Preferencje, zapis dowodu decyzji o zgodzie bez adresu IP, własne dzienne liczniki zdarzeń po zgodzie na Statystyki i opis dziennika agentów AI.',
      en: 'A consent banner, Google Analytics 4 only after consent to Statistics, Mouseflow session recordings only after a separate consent, remembering the theme between visits after consent to Preferences, a record of each consent decision without the IP address, the site’s own daily event counts after consent to Statistics, and a description of the AI agent log.',
    },
    fingerprint: {
      structure: '539192b8eb654a6e',
      content: '6134dae9c31f12aa',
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
 * Session recordings have their own switch, separate from Statistics, because
 * recording behaviour is more intrusive than counting it (ADR-0001).
 */
export const consentCategories = [
  {
    id: 'necessary',
    name: { pl: 'Niezbędne', en: 'Necessary' },
    description: {
      pl: 'Zapamiętują Twoją decyzję o zgodzie i motyw na czas wizyty. Zawsze aktywne.',
      en: 'Remember your consent decision and the theme during your visit. Always active.',
    },
  },
  {
    id: 'preferences',
    name: { pl: 'Preferencje', en: 'Preferences' },
    description: {
      pl: 'Zapamiętują wybrany motyw (jasny lub ciemny) między wizytami. Bez tej zgody motyw obowiązuje do zamknięcia przeglądarki.',
      en: 'Remember the theme you chose (light or dark) between visits. Without this consent, it lasts until you close the browser.',
    },
  },
  {
    id: 'statistics',
    name: { pl: 'Statystyki', en: 'Statistics' },
    description: {
      pl: 'Google Analytics 4 mierzy, które sekcje są czytane i jak szybko działa strona, bez reklam i profilowania. Google przetwarza dane w moim imieniu, a pliki cookie _ga i _ga_<ID> są przechowywane 13 miesięcy. Kopię zdarzeń analizuję w bazie BigQuery w UE i przechowuję przez 60 dni. Zdarzenia zliczam też na własnym serwerze, tylko jako dzienne sumy.',
      en: 'Google Analytics 4 measures which sections are read and how fast the site is, with no advertising or profiling. Google processes the data on my behalf, and the _ga and _ga_<ID> cookies are kept for 13 months. I analyse a copy of the events in a BigQuery database in the EU and keep it for 60 days. I also count the events on my own server, as daily totals only.',
    },
  },
  {
    id: 'recordings',
    name: { pl: 'Nagrania sesji i mapy ciepła', en: 'Session recordings and heatmaps' },
    description: {
      pl: 'Mouseflow nagrywa ruchy myszy, kliknięcia i przewijanie, żebym widziała, gdzie strona sprawia trudność. Pola formularzy i wpisywany tekst nie są zapisywane. Mouseflow przetwarza dane w moim imieniu w UE i przechowuje je przez miesiąc.',
      en: 'Mouseflow records mouse movements, clicks and scrolling, so I can see where the site is hard to use. Form fields and typed text are not captured. Mouseflow processes the data on my behalf in the EU and keeps it for one month.',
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
    pl: 'Za Twoją zgodą zapamiętam wybrany motyw strony, użyję Google Analytics 4, żeby sprawdzić, które części strony są czytane i jak szybko działa, i Mouseflow, żeby zobaczyć, gdzie strona sprawia trudność. Nic z tego nie służy reklamom ani profilowaniu. Do czasu Twojej decyzji nic nie jest uruchamiane, a odmowa nie ogranicza działania strony.',
    en: 'With your consent, I will remember the theme you choose, use Google Analytics 4 to see which parts of this site are read and how fast it is, and Mouseflow to see where the site is hard to use. None of this is used for advertising or profiling. Nothing runs until you decide, and declining does not limit the site.',
  },
  acceptAll: { pl: 'Akceptuj wszystkie', en: 'Accept all' },
  rejectAll: { pl: 'Odrzuć wszystkie', en: 'Reject all' },
  settings: { pl: 'Dostosuj', en: 'Customise' },
  tabConsent: { pl: 'Zgoda', en: 'Consent' },
  tabDetails: { pl: 'Szczegóły', en: 'Details' },
  save: { pl: 'Zapisz wybór', en: 'Save my choice' },
  details: {
    pl: 'Więcej w polityce prywatności',
    en: 'More in the privacy policy',
  },
  withdraw: {
    pl: 'Decyzję zmienisz w każdej chwili w stopce strony.',
    en: 'You can change your decision at any time in the footer.',
  },
} as const satisfies Record<string, Localized>;
