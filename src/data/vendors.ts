import type { Lang } from '../i18n/ui';

type Localized = Record<Lang, string>;

/**
 * Consent categories (CLAUDE.md, section 6). "preferences" keeps a theme the
 * visitor chose across visits (ADR-0008). "recordings" covers session
 * recordings and heatmaps (ADR-0001, ADR-0006).
 */
export type ConsentCategory = 'necessary' | 'preferences' | 'statistics' | 'recordings';

/**
 * Every outside company that receives personal data because of this site.
 *
 * Article 13(1)(e) GDPR requires naming the recipients, and Article 13(1)(f)
 * the safeguards for transfers outside the EEA. The privacy policy renders this
 * list, processing.ts must reference every entry (tests/policy.test.ts), and
 * the Playwright privacy test fails when the browser contacts a host that is
 * not listed in `domains`.
 */
export interface Vendor {
  /** Stable identifier used by processing.ts and deviceStorage. */
  id: string;
  /** Legal entity that receives the data, as named in its own terms. */
  name: string;
  seat: Localized;
  /**
   * "processor": processes data on my instructions under a data processing
   * agreement (Article 28 GDPR). "controller": decides on its own how the data
   * is used, under its own privacy policy.
   */
  role: 'processor' | 'controller';
  service: Localized;
  data: Localized;
  /** Where the data is processed and the legal safeguard for non-EEA transfers. */
  transfers: Localized;
  /** The vendor's own privacy notice, linked from the policy. */
  privacyUrl: string;
  /**
   * Hosts the visitor's browser contacts for this vendor. Empty when the
   * vendor only works on the server side or by email.
   */
  domains: readonly string[];
}

export const vendors = [
  {
    id: 'cloudflare',
    name: 'Cloudflare, Inc.',
    seat: { pl: 'USA', en: 'USA' },
    role: 'processor',
    service: {
      pl: 'Hosting strony, ochrona przed atakami, zbiorcze statystyki ruchu po stronie serwera i przekazywanie poczty z adresu contact@datawithnela.com do mojej skrzynki.',
      en: 'Site hosting, protection against attacks, aggregate server-side traffic statistics and forwarding of email from contact@datawithnela.com to my mailbox.',
    },
    data: {
      pl: 'Adres IP i dane techniczne żądania (np. adres odwiedzanej podstrony, typ przeglądarki). Przy poczcie: adres nadawcy i treść wiadomości w drodze do skrzynki oraz dziennik dostarczenia (nadawca, odbiorca, status).',
      en: 'IP address and technical request data (such as the page requested and the browser type). For email: the sender’s address and the message in transit to the mailbox, and a delivery log (sender, recipient, status).',
    },
    transfers: {
      pl: 'Sieć serwerów na całym świecie, w tym w USA. Zabezpieczenia: EU-US Data Privacy Framework, a w razie jego utraty standardowe klauzule umowne (umowa powierzenia Cloudflare).',
      en: 'A global server network, including the USA. Safeguards: the EU-US Data Privacy Framework and, should it lapse, standard contractual clauses (Cloudflare’s data processing addendum).',
    },
    privacyUrl: 'https://www.cloudflare.com/privacypolicy/',
    domains: [],
  },
  {
    id: 'google',
    name: 'Google Ireland Limited',
    seat: { pl: 'Irlandia', en: 'Ireland' },
    role: 'controller',
    service: {
      pl: 'Skrzynka Gmail, do której trafiają wiadomości wysłane na adres kontaktowy. To konto prywatne, a nie Google Workspace, więc Google przetwarza dane jako osobny administrator, na zasadach własnej polityki prywatności.',
      en: 'The Gmail mailbox that receives messages sent to the contact address. It is a personal account, not Google Workspace, so Google processes the data as a separate controller, under its own privacy policy.',
    },
    data: {
      pl: 'Treść wiadomości, adres e-mail i dane podane w korespondencji.',
      en: 'Message content, email address and any details shared in the correspondence.',
    },
    transfers: {
      pl: 'Google przekazuje dane m.in. do USA, do Google LLC, na podstawie EU-US Data Privacy Framework i standardowych klauzul umownych.',
      en: 'Google transfers data to, among others, Google LLC in the USA, under the EU-US Data Privacy Framework and standard contractual clauses.',
    },
    privacyUrl: 'https://policies.google.com/privacy',
    domains: [],
  },
  {
    id: 'brevo',
    name: 'Brevo SAS',
    seat: { pl: 'Francja', en: 'France' },
    role: 'processor',
    service: {
      pl: 'Serwer wysyłkowy (SMTP), przez który wychodzą moje odpowiedzi z adresu contact@datawithnela.com.',
      en: 'The outgoing mail (SMTP) server that sends my replies from contact@datawithnela.com.',
    },
    data: {
      pl: 'Adres e-mail odbiorcy i treść odpowiedzi w trakcie wysyłki. Potem tylko dziennik wysyłki bez treści wiadomości, przechowywany przez miesiąc.',
      en: 'The recipient’s email address and the content of the reply while it is being sent. After that, only a sending log without the message content, kept for one month.',
    },
    transfers: {
      pl: 'Serwery w Unii Europejskiej. Jeśli podwykonawca Brevo przetwarza dane poza EOG, stosowane są standardowe klauzule umowne.',
      en: 'Servers in the European Union. Where a Brevo sub-processor handles data outside the EEA, standard contractual clauses apply.',
    },
    privacyUrl: 'https://www.brevo.com/legal/privacypolicy/',
    domains: [],
  },
  {
    id: 'google-analytics',
    name: 'Google Ireland Limited',
    seat: { pl: 'Irlandia', en: 'Ireland' },
    role: 'processor',
    service: {
      pl: 'Google Analytics 4 i Google Tag Manager: statystyki korzystania ze strony, tylko po Twojej zgodzie na Statystyki. Google działa na podstawie Google Ads Data Processing Terms jako podmiot przetwarzający. Sygnały reklamowe są na stałe wyłączone.',
      en: 'Google Analytics 4 and Google Tag Manager: statistics on how the site is used, only after you consent to Statistics. Google acts as a processor under the Google Ads Data Processing Terms. Advertising signals are permanently switched off.',
    },
    data: {
      pl: 'Pseudonimowy identyfikator z cookie, odwiedzone podstrony, zdarzenia z planu pomiaru opisanego na stronie Lab, w tym szybkość strony, ogólne informacje o urządzeniu i przeglądarce oraz przybliżona lokalizacja (kraj, region). Adres IP służy tylko do ustalenia lokalizacji i jest odrzucany: Google nie zapisuje adresów IP osób z UE.',
      en: 'A pseudonymous identifier from a cookie, the pages visited, the events of the measurement plan shown on the Lab page, including the speed of the site, general device and browser information and approximate location (country, region). The IP address is used only to derive the location and is then discarded: Google does not store IP addresses of people in the EU.',
    },
    transfers: {
      pl: 'Dane z UE trafiają najpierw na serwery Google w UE, a potem do Google LLC w USA. Zabezpieczenia: EU-US Data Privacy Framework i standardowe klauzule umowne.',
      en: 'Data from the EU first reaches Google servers in the EU and is then processed by Google LLC in the USA. Safeguards: the EU-US Data Privacy Framework and standard contractual clauses.',
    },
    privacyUrl: 'https://business.safety.google/adsprocessorterms/',
    domains: [
      'www.googletagmanager.com',
      'www.google-analytics.com',
      'region1.google-analytics.com',
      'region1.analytics.google.com',
    ],
  },
  {
    id: 'google-cloud',
    name: 'Google Cloud Poland Sp. z o.o.',
    seat: { pl: 'Polska', en: 'Poland' },
    role: 'processor',
    service: {
      pl: 'BigQuery: baza, do której Google Analytics raz dziennie kopiuje zdarzenia zebrane po Twojej zgodzie na Statystyki. Google Cloud działa na podstawie Cloud Data Processing Addendum jako podmiot przetwarzający.',
      en: 'BigQuery: the database to which Google Analytics copies, once a day, the events collected after you consent to Statistics. Google Cloud acts as a processor under the Cloud Data Processing Addendum.',
    },
    data: {
      pl: 'Kopia zdarzeń z Google Analytics: pseudonimowy identyfikator z cookie, odwiedzone podstrony, zdarzenia z planu pomiaru, ogólne informacje o urządzeniu i przeglądarce oraz przybliżona lokalizacja (kraj, region). Bez adresu IP. Kopia wygasa po 60 dniach.',
      en: 'A copy of the Google Analytics events: a pseudonymous identifier from a cookie, the pages visited, the events of the measurement plan, general device and browser information and approximate location (country, region). No IP address. The copy expires after 60 days.',
    },
    transfers: {
      pl: 'Baza jest przechowywana w centrach danych w Unii Europejskiej. Jeśli podwykonawca Google przetwarza dane poza EOG, np. przy wsparciu technicznym, zabezpieczeniem są EU-US Data Privacy Framework albo standardowe klauzule umowne.',
      en: 'The database is stored in data centres in the European Union. Where a Google sub-processor handles data outside the EEA, for example for technical support, the safeguards are the EU-US Data Privacy Framework or standard contractual clauses.',
    },
    privacyUrl: 'https://cloud.google.com/terms/data-processing-addendum',
    domains: [],
  },
  {
    id: 'mouseflow',
    name: 'Mouseflow ApS',
    seat: { pl: 'Dania', en: 'Denmark' },
    role: 'processor',
    service: {
      pl: 'Mouseflow: nagrania sesji i mapy ciepła, tylko po Twojej osobnej zgodzie na nagrania. Mouseflow działa na podstawie umowy powierzenia jako podmiot przetwarzający.',
      en: 'Mouseflow: session recordings and heatmaps, only after your separate consent to recordings. Mouseflow acts as a processor under a data processing agreement.',
    },
    data: {
      pl: 'Ruchy myszy, kliknięcia, przewijanie i odwiedzone podstrony, ogólne dane o urządzeniu i przeglądarce oraz przybliżona lokalizacja (kraj, region). Tekst wpisywany w pola nie jest zapisywany. Adres IP jest potrzebny do samego połączenia, ale Mouseflow go nie zapisuje.',
      en: 'Mouse movements, clicks, scrolling and the pages visited, general device and browser information and approximate location (country, region). Text typed into fields is not captured. The IP address is needed for the connection itself, but Mouseflow does not store it.',
    },
    transfers: {
      pl: 'Dane tej strony są przechowywane wyłącznie w centrum danych w UE (Google Cloud, Belgia lub Holandia), oddzielonym od centrum danych w USA. Wsparcie techniczne zapewnia też spółka zależna w USA. Zabezpieczenia: EU-US Data Privacy Framework i standardowe klauzule umowne.',
      en: 'This site’s data is stored only in an EU data centre (Google Cloud, Belgium or the Netherlands), kept separate from the US data centre. Technical support is also provided by an affiliate in the USA. Safeguards: the EU-US Data Privacy Framework and standard contractual clauses.',
    },
    privacyUrl: 'https://mouseflow.com/legal/visitor/privacy-policy/',
    domains: ['cdn.mouseflow.com', 'o2.mouseflow.com'],
  },
] as const satisfies readonly Vendor[];

export type VendorId = (typeof vendors)[number]['id'];

/**
 * Every value the site writes to, or reads from, the visitor's device.
 *
 * Article 399 of the Polish Electronic Communications Law and Article 5(3) of
 * the ePrivacy Directive cover any storage on the device, not only cookies, so
 * localStorage and sessionStorage are listed too. The privacy policy renders
 * this list, and the Playwright privacy test fails when the browser holds a key
 * that is missing here, so the published table cannot fall behind the code.
 */
export interface DeviceStorage {
  /** A trailing * stands for a part set at run time, e.g. _ga_* for _ga_<container-id>. */
  key: string;
  type: 'cookie' | 'localStorage' | 'sessionStorage';
  /** "self" for the site's own code, otherwise a vendor id. */
  vendor: 'self' | VendorId;
  category: ConsentCategory;
  purpose: Localized;
  /** When the value is written. */
  trigger: Localized;
  retention: Localized;
}

export const deviceStorage: readonly DeviceStorage[] = [
  {
    key: 'theme',
    type: 'sessionStorage',
    vendor: 'self',
    category: 'necessary',
    purpose: {
      pl: 'Utrzymuje wybrany przez Ciebie motyw (jasny albo ciemny) na kolejnych podstronach podczas wizyty.',
      en: 'Keeps the theme you chose (light or dark) on the following pages during your visit.',
    },
    trigger: {
      pl: 'Dopiero gdy przełączysz motyw. Bez tego strona korzysta z ustawień systemu i niczego nie zapisuje.',
      en: 'Only when you switch the theme yourself. Otherwise the site follows your system setting and stores nothing.',
    },
    retention: {
      pl: 'Do zamknięcia karty lub przeglądarki.',
      en: 'Until you close the tab or browser.',
    },
  },
  {
    key: 'theme',
    type: 'localStorage',
    vendor: 'self',
    category: 'preferences',
    purpose: {
      pl: 'Zapamiętuje wybrany przez Ciebie motyw między wizytami.',
      en: 'Remembers the theme you chose between visits.',
    },
    trigger: {
      pl: 'Gdy przełączysz motyw i masz zgodę na Preferencje.',
      en: 'When you switch the theme and have consented to Preferences.',
    },
    retention: {
      pl: 'Do wycofania zgody na Preferencje albo wyczyszczenia danych strony.',
      en: 'Until you withdraw consent to Preferences or clear the site data.',
    },
  },
  {
    key: 'consent',
    type: 'localStorage',
    vendor: 'self',
    category: 'necessary',
    purpose: {
      pl: 'Zapamiętuje Twoją decyzję w sprawie zgody i jej identyfikator (consent_id), żeby nie pytać przy każdej odsłonie i żeby wycofanie działało od razu.',
      en: 'Remembers your consent decision and its identifier (consent_id), so you are not asked on every page and a withdrawal takes effect at once.',
    },
    trigger: {
      pl: 'Gdy wybierzesz jedną z opcji na banerze zgody.',
      en: 'When you choose an option on the consent banner.',
    },
    retention: {
      pl: 'Do czasu wyczyszczenia danych strony. Po 6 miesiącach albo po zmianie zasad przetwarzania strona pyta ponownie.',
      en: 'Until you clear the site data. After 6 months, or when what is processed changes, the site asks again.',
    },
  },
  {
    key: '_ga',
    type: 'cookie',
    vendor: 'google-analytics',
    category: 'statistics',
    purpose: {
      pl: 'Google Analytics 4: pseudonimowy identyfikator, który pozwala odróżnić kolejne wizyty tej samej przeglądarki.',
      en: 'Google Analytics 4: a pseudonymous identifier that tells repeat visits of the same browser apart.',
    },
    trigger: {
      pl: 'Tylko po zgodzie na Statystyki. Usuwane, gdy wycofasz zgodę.',
      en: 'Only after you consent to Statistics. Deleted when you withdraw consent.',
    },
    retention: { pl: '13 miesięcy.', en: '13 months.' },
  },
  {
    key: '_ga_*',
    type: 'cookie',
    vendor: 'google-analytics',
    category: 'statistics',
    purpose: {
      pl: 'Google Analytics 4: stan bieżącej sesji (numer i początek wizyty).',
      en: 'Google Analytics 4: the state of the current session (visit number and start).',
    },
    trigger: {
      pl: 'Tylko po zgodzie na Statystyki. Usuwane, gdy wycofasz zgodę.',
      en: 'Only after you consent to Statistics. Deleted when you withdraw consent.',
    },
    retention: { pl: '13 miesięcy.', en: '13 months.' },
  },
  {
    key: 'mf_*',
    type: 'cookie',
    vendor: 'mouseflow',
    category: 'recordings',
    purpose: {
      pl: 'Mouseflow: identyfikator bieżącego nagrania, który łączy odsłony jednej wizyty.',
      en: 'Mouseflow: an identifier of the current recording that links the pages of one visit.',
    },
    trigger: {
      pl: 'Tylko po zgodzie na nagrania sesji. Usuwane, gdy wycofasz zgodę.',
      en: 'Only after you consent to session recordings. Deleted when you withdraw consent.',
    },
    retention: { pl: 'Do końca wizyty.', en: 'Until the end of the visit.' },
  },
  {
    key: 'mf_user',
    type: 'cookie',
    vendor: 'mouseflow',
    category: 'recordings',
    purpose: {
      pl: 'Mouseflow: znacznik tak lub nie, czy to Twoja kolejna wizyta.',
      en: 'Mouseflow: a yes-or-no flag showing whether this is a repeat visit.',
    },
    trigger: {
      pl: 'Tylko po zgodzie na nagrania sesji. Usuwane, gdy wycofasz zgodę.',
      en: 'Only after you consent to session recordings. Deleted when you withdraw consent.',
    },
    retention: { pl: '90 dni.', en: '90 days.' },
  },
];

/** Whether a stored key matches an entry, honouring a trailing * wildcard. */
export function matchesStorageKey(entry: Pick<DeviceStorage, 'key'>, key: string): boolean {
  return entry.key.endsWith('*') ? key.startsWith(entry.key.slice(0, -1)) : entry.key === key;
}
