import type { Lang } from '../i18n/ui';

type Localized = Record<Lang, string>;

/**
 * Consent categories (CLAUDE.md, section 6). Only "necessary" is in use until
 * Release 2 adds the consent banner.
 */
export type ConsentCategory = 'necessary' | 'statistics' | 'recordings';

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
    type: 'localStorage',
    vendor: 'self',
    category: 'necessary',
    purpose: {
      pl: 'Zapamiętuje wybrany przez Ciebie motyw: jasny albo ciemny.',
      en: 'Remembers the theme you chose: light or dark.',
    },
    trigger: {
      pl: 'Dopiero gdy przełączysz motyw. Bez tego strona korzysta z ustawień systemu i niczego nie zapisuje.',
      en: 'Only when you switch the theme yourself. Otherwise the site follows your system setting and stores nothing.',
    },
    retention: {
      pl: 'Do czasu wyczyszczenia danych strony w przeglądarce.',
      en: 'Until you clear the site data in your browser.',
    },
  },
];
