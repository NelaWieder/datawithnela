import type { Lang } from '../i18n/ui';
import type { ConsentCategory, VendorId } from './vendors';

type Localized = Record<Lang, string>;

/** Legal bases of Article 6(1) GDPR used on this site. */
export type LegalBasis = 'consent' | 'contract' | 'legal-obligation' | 'legitimate-interest';

/** The letter of Article 6(1) GDPR for each basis, rendered next to its name. */
export const legalBasisArticle: Record<LegalBasis, string> = {
  consent: 'a',
  contract: 'b',
  'legal-obligation': 'c',
  'legitimate-interest': 'f',
};

export interface Basis {
  basis: LegalBasis;
  /**
   * When the basis applies and, for legitimate interest, which interest is
   * pursued (Article 13(1)(d) GDPR).
   */
  explanation: Localized;
}

/**
 * One purpose for which the site processes personal data: a public, simplified
 * record of processing activities. The privacy policy renders one block per
 * entry, so adding a tool means adding its purpose here first.
 *
 * tests/policy.test.ts checks the rules a policy must follow: every recipient
 * exists in vendors.ts, every vendor is used, consent-based processing names
 * its consent category, and data not collected from the person names its
 * source (Article 14 GDPR).
 */
export interface ProcessingActivity {
  id: string;
  purpose: Localized;
  data: Localized;
  /** Only when the data does not come from the person (Article 14(2)(f) GDPR). */
  source?: Localized;
  bases: readonly Basis[];
  /** Consent category that controls this processing, required for consent. */
  consentCategory?: ConsentCategory;
  retention: Localized;
  recipients: readonly VendorId[];
}

export const processingActivities: readonly ProcessingActivity[] = [
  {
    id: 'site-delivery',
    purpose: {
      pl: 'Wyświetlenie strony i ochrona przed atakami',
      en: 'Displaying the site and protecting it from attacks',
    },
    data: {
      pl: 'Adres IP i dane techniczne żądania, które przeglądarka wysyła przy każdym połączeniu (np. adres podstrony, typ przeglądarki, język).',
      en: 'IP address and the technical request data a browser sends with every connection (such as the page address, browser type and language).',
    },
    bases: [
      {
        basis: 'legitimate-interest',
        explanation: {
          pl: 'Mój interes to bezpieczne i sprawne udostępnienie strony. Bez tych danych serwer nie może odesłać strony do Twojej przeglądarki.',
          en: 'My interest is to provide the site securely and reliably. Without this data the server cannot send the page to your browser.',
        },
      },
    ],
    retention: {
      pl: 'Nie zapisuję tych danych. Cloudflare przetwarza je w trakcie obsługi żądania i przez krótki czas w systemach bezpieczeństwa, zgodnie z umową powierzenia.',
      en: 'I do not store this data. Cloudflare processes it while handling the request and briefly in its security systems, as set out in its data processing addendum.',
    },
    recipients: ['cloudflare'],
  },
  {
    id: 'traffic-statistics',
    purpose: {
      pl: 'Zbiorcze statystyki ruchu po stronie serwera',
      en: 'Aggregate server-side traffic statistics',
    },
    data: {
      pl: 'Cloudflare zlicza żądania na podstawie danych technicznych. Widzę wyłącznie zestawienia, np. liczbę odwiedzin, kraje i najczęściej otwierane podstrony, bez adresów IP i bez możliwości rozpoznania pojedynczej osoby. Ten pomiar nie używa cookies ani skryptów w przeglądarce.',
      en: 'Cloudflare counts requests based on technical data. I only see totals, such as the number of visits, countries and the most visited pages, with no IP addresses and no way to single out a person. This measurement uses no cookies or scripts in the browser.',
    },
    bases: [
      {
        basis: 'legitimate-interest',
        explanation: {
          pl: 'Mój interes to wiedzieć, czy strona działa i ile osób ją odwiedza, bez śledzenia kogokolwiek.',
          en: 'My interest is to know whether the site works and how many people visit it, without tracking anyone.',
        },
      },
    ],
    retention: {
      pl: 'Zestawienia są dostępne w panelu Cloudflare przez okres wynikający z mojego planu, a potem znikają. Nie eksportuję ich.',
      en: 'The totals are available in the Cloudflare dashboard for the period my plan allows and then disappear. I do not export them.',
    },
    recipients: ['cloudflare'],
  },
  {
    id: 'correspondence',
    purpose: {
      pl: 'Odpowiedź na wiadomość e-mail',
      en: 'Replying to your email',
    },
    data: {
      pl: 'Twój adres e-mail, imię i nazwisko, jeśli je podasz, treść wiadomości i inne dane, które zdecydujesz się przekazać.',
      en: 'Your email address, your name if you give it, the content of the message and any other details you choose to share.',
    },
    bases: [
      {
        basis: 'legitimate-interest',
        explanation: {
          pl: 'Mój interes to odpowiedzieć na wiadomość i prowadzić rozmowę, np. o współpracy.',
          en: 'My interest is to reply and continue the conversation, for example about working together.',
        },
      },
      {
        basis: 'contract',
        explanation: {
          pl: 'Gdy rozmowa dotyczy zawarcia umowy, np. zatrudnienia albo zlecenia: działania przed jej zawarciem, podejmowane na Twoje żądanie.',
          en: 'When the conversation concerns a contract, such as employment or a commission: steps taken at your request before entering into it.',
        },
      },
    ],
    retention: {
      pl: 'Do zakończenia rozmowy, a potem najwyżej 3 lata, na wypadek ewentualnych roszczeń lub wznowienia rozmowy. Możesz poprosić o wcześniejsze usunięcie.',
      en: 'Until the conversation ends and then for no longer than 3 years, in case of claims or a follow-up. You can ask me to delete it sooner.',
    },
    recipients: ['cloudflare', 'google', 'brevo'],
  },
  {
    id: 'recommendations',
    purpose: {
      pl: 'Cytaty z rekomendacji zawodowych',
      en: 'Quotes from professional recommendations',
    },
    data: {
      pl: 'Fragment rekomendacji, rola autorki lub autora, nasza relacja zawodowa (np. przełożony, dryg.pl) i data. Nie publikuję imion, nazwisk ani zdjęć. Ze względu na rolę i miejsce pracy osoby, które znają autora, mogą go jednak rozpoznać.',
      en: 'An excerpt from the recommendation, the author’s role, our working relationship (for example, manager at dryg.pl) and the date. I do not publish names or photos. Because of the role and workplace, people who know the author may still recognise them.',
    },
    source: {
      pl: 'Rekomendacje opublikowane na moim profilu LinkedIn.',
      en: 'Recommendations published on my LinkedIn profile.',
    },
    bases: [
      {
        basis: 'legitimate-interest',
        explanation: {
          pl: 'Mój interes to pokazanie opinii o mojej pracy osobom, które rozważają współpracę ze mną. Autorki i autorzy napisali te rekomendacje publicznie, z myślą o takim użyciu.',
          en: 'My interest is to show feedback on my work to people considering working with me. The authors wrote these recommendations publicly, with this kind of use in mind.',
        },
      },
    ],
    retention: {
      pl: 'Dopóki strona-CV jest opublikowana. Jeśli jesteś autorką lub autorem cytatu i nie chcesz go tu widzieć, napisz, a usunę go bez dyskusji.',
      en: 'For as long as the CV site is published. If you wrote one of the quotes and would rather not see it here, write to me and I will remove it, no questions asked.',
    },
    recipients: ['cloudflare'],
  },
];
