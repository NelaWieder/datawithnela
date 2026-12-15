import type { Lang } from '../i18n/ui';

type Localized = Record<Lang, string>;

/**
 * Consent categories (CLAUDE.md, section 6). Only "necessary" is in use until
 * Release 2 adds the consent banner.
 */
export type ConsentCategory = 'necessary' | 'statistics' | 'recordings';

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
  vendor: string;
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
    vendor: 'datawithnela.com',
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

/**
 * Service providers that process personal data on the site's behalf, and what
 * they process. Listed in the privacy policy.
 */
export interface Processor {
  name: string;
  /** Registered seat, for transparency about where the provider is based. */
  seat: Localized;
  service: Localized;
  data: Localized;
  /** Legal mechanism for transfers outside the EEA, if any. */
  transfers: Localized;
}

export const processors: readonly Processor[] = [
  {
    name: 'Cloudflare, Inc.',
    seat: { pl: 'USA', en: 'USA' },
    service: {
      pl: 'Hosting strony, ochrona przed atakami, przekazywanie poczty na adres contact@datawithnela.com.',
      en: 'Site hosting, protection against attacks, forwarding of email sent to contact@datawithnela.com.',
    },
    data: {
      pl: 'Adres IP i dane techniczne żądania (np. typ przeglądarki); treść i nadawca wiadomości e-mail w drodze do skrzynki.',
      en: 'IP address and technical request data (such as the browser type); content and sender of emails in transit to the mailbox.',
    },
    transfers: {
      pl: 'EU-US Data Privacy Framework i standardowe klauzule umowne.',
      en: 'EU-US Data Privacy Framework and standard contractual clauses.',
    },
  },
  {
    name: 'Google LLC',
    seat: { pl: 'USA', en: 'USA' },
    service: {
      pl: 'Skrzynka pocztowa, do której trafiają wiadomości wysłane na adres kontaktowy.',
      en: 'Mailbox that receives messages sent to the contact address.',
    },
    data: {
      pl: 'Treść wiadomości, adres e-mail i dane podane w korespondencji.',
      en: 'Message content, email address and any details shared in the correspondence.',
    },
    transfers: {
      pl: 'EU-US Data Privacy Framework i standardowe klauzule umowne.',
      en: 'EU-US Data Privacy Framework and standard contractual clauses.',
    },
  },
  {
    name: 'Sendinblue SAS (Brevo)',
    seat: { pl: 'Francja', en: 'France' },
    service: {
      pl: 'Wysyłka odpowiedzi z adresu contact@datawithnela.com.',
      en: 'Sending replies from contact@datawithnela.com.',
    },
    data: {
      pl: 'Adres e-mail odbiorcy i treść odpowiedzi.',
      en: 'Recipient’s email address and the content of the reply.',
    },
    transfers: {
      pl: 'Dane przetwarzane w Unii Europejskiej.',
      en: 'Data processed in the European Union.',
    },
  },
];
