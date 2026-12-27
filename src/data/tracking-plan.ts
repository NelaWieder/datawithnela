import type { Lang } from '../i18n/ui';

type Localized = Record<Lang, string>;

/**
 * The data contract of the site: every event the site may send to the
 * dataLayer, with its parameters and business meaning. src/lib/track.ts is the
 * only way to send an event, and its types come from this file, so an event
 * outside the plan does not compile. tests/consent.spec.ts also checks the
 * dataLayer in a real browser. The Lab page renders this plan.
 *
 * Event names follow GA4: recommended events where one exists, snake_case
 * otherwise, and nothing that Enhanced Measurement already collects
 * (page_view, scroll, outbound click, file_download).
 */
export interface ParameterSpec {
  /** Allowed values; omitted for free text and numbers. */
  values?: readonly string[];
  /** Set for a measured number; every other parameter is text. */
  type?: 'number';
  description: Localized;
}

export interface EventSpec {
  kind: 'recommended' | 'custom';
  description: Localized;
  /** The question the event helps answer. */
  question: Localized;
  /** Sent to GA4 only, not counted by the first-party statistics (ADR-0009, ADR-0013). */
  ga4Only?: true;
  parameters: Readonly<Record<string, ParameterSpec>>;
}

export const trackingPlan = {
  select_content: {
    kind: 'recommended',
    description: {
      pl: 'Otwarcie treści schowanej na pierwszy rzut oka: pełnego opisu projektu, szczegółów doświadczenia, pełnej listy certyfikatów, pozostałych rekomendacji albo zrzutu ekranu w galerii.',
      en: 'Opening content that is hidden at first glance: a project’s full case study, experience details, the full list of certificates, more recommendations or a screenshot in the gallery.',
    },
    question: {
      pl: 'Które części CV warto rozwinąć, a które mogą zostać krótkie?',
      en: 'Which parts of the CV are worth expanding, and which can stay short?',
    },
    parameters: {
      content_type: {
        values: [
          'project_details',
          'experience_details',
          'certificates',
          'recommendations',
          'gallery_image',
        ],
        description: { pl: 'Rodzaj treści.', en: 'Type of content.' },
      },
      content_id: {
        description: {
          pl: 'Który element: projekt, firma, numer zrzutu albo nazwa listy.',
          en: 'Which item: the project, the company, the screenshot number or the list name.',
        },
      },
    },
  },
  contact_email_copy: {
    kind: 'custom',
    description: {
      pl: 'Skopiowanie adresu e-mail przyciskiem „Kopiuj adres”.',
      en: 'Copying the email address with the “Copy address” button.',
    },
    question: {
      pl: 'Czy odwiedzający chcą się skontaktować? Kliknięcie w link mailto mierzy GA4 samo, kopiowania już nie.',
      en: 'Do visitors intend to get in touch? GA4 measures mailto clicks on its own, but not copying.',
    },
    parameters: {},
  },
  ui_preference_change: {
    kind: 'custom',
    description: {
      pl: 'Zmiana motywu albo języka strony.',
      en: 'Switching the theme or the language of the site.',
    },
    question: {
      pl: 'Czy ciemny motyw i wersja angielska są używane na tyle, by je dalej rozwijać?',
      en: 'Are the dark theme and the English version used enough to keep investing in them?',
    },
    parameters: {
      preference_type: {
        values: ['theme', 'language'],
        description: { pl: 'Co zmieniono.', en: 'What was changed.' },
      },
      preference_value: {
        values: ['light', 'dark', 'pl', 'en'],
        description: { pl: 'Nowa wartość.', en: 'The new value.' },
      },
    },
  },
  web_vitals: {
    kind: 'custom',
    description: {
      pl: 'Wynik jednego z trzech wskaźników Core Web Vitals: LCP (kiedy widać główną treść), INP (jak szybko strona reaguje na kliknięcie) albo CLS (czy układ strony nie skacze).',
      en: 'The result of one of the three Core Web Vitals: LCP (when the main content appears), INP (how quickly the page reacts to a click) or CLS (whether the layout jumps).',
    },
    question: {
      pl: 'Czy strona jest szybka na prawdziwych telefonach i komputerach, a nie tylko w teście?',
      en: 'Is the site fast on real phones and computers, not only in a test?',
    },
    ga4Only: true,
    parameters: {
      metric_name: {
        values: ['LCP', 'INP', 'CLS'],
        description: { pl: 'Który wskaźnik.', en: 'Which metric.' },
      },
      metric_value: {
        type: 'number',
        description: {
          pl: 'Wynik: milisekundy dla LCP i INP, liczba bez jednostki dla CLS.',
          en: 'The result: milliseconds for LCP and INP, a number without a unit for CLS.',
        },
      },
      metric_rating: {
        values: ['good', 'needs-improvement', 'poor'],
        description: {
          pl: 'Ocena według progów Google.',
          en: 'The rating by Google’s thresholds.',
        },
      },
      metric_id: {
        description: {
          pl: 'Losowy numer pomiaru na jednej odsłonie. Pozwala nie policzyć dwa razy wyniku, który zmienił się w trakcie.',
          en: 'A random number of the measurement on one page view, so a result that changed along the way is not counted twice.',
        },
      },
    },
  },
} as const satisfies Record<string, EventSpec>;

/** Parameters added to every event by src/lib/track.ts. */
export const commonParameters = {
  page_language: {
    values: ['pl', 'en'],
    description: { pl: 'Język strony.', en: 'Language of the page.' },
  },
  theme_mode: {
    values: ['light', 'dark'],
    description: {
      pl: 'Motyw widoczny w chwili zdarzenia.',
      en: 'The theme shown when the event happened.',
    },
  },
} as const satisfies Record<string, ParameterSpec>;

/**
 * dataLayer messages that are not analytics events: GTM's own lifecycle
 * (gtm.*) and the consent trigger, which only tells GTM to re-evaluate tags.
 * consent_update is deliberately not a metric: GA4 in Basic mode never sees
 * refusals, so acceptance rates come from the consent log in D1 (ADR-0002).
 */
export const systemMessages = ['consent_update'] as const;

export type EventName = keyof typeof trackingPlan;

/** Whether the first-party statistics count this event next to GA4. */
export function isCountedFirstParty(event: EventName): boolean {
  const spec: EventSpec = trackingPlan[event];
  return spec.ga4Only !== true;
}

type ParameterValue<Spec> = Spec extends { values: readonly (infer Value)[] }
  ? Value
  : Spec extends { type: 'number' }
    ? number
    : string;

export type EventParameters<Name extends EventName> = {
  -readonly [Key in keyof (typeof trackingPlan)[Name]['parameters']]: ParameterValue<
    (typeof trackingPlan)[Name]['parameters'][Key]
  >;
};
