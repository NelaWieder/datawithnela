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
    id: 'consent-proof',
    purpose: {
      pl: 'Dowód Twojej decyzji w sprawie zgody',
      en: 'Proof of your consent decision',
    },
    data: {
      pl: 'Losowy identyfikator zgody (consent_id) zapisany w Twojej przeglądarce, czas decyzji według Twojej przeglądarki i czas zapisu na serwerze, wersja polityki, skrót tekstu banera wyświetlonego w chwili decyzji, wersja kodu strony, użyty przycisk (akceptuj wszystkie, odrzuć wszystkie, zapisz ustawienia), wybór dla każdej kategorii, język strony i rodzaj decyzji (pierwszy wybór, zmiana, wycofanie). Bez adresu IP, bez informacji o przeglądarce i bez odcisku urządzenia. Identyfikator zgody widzisz w ustawieniach prywatności. Jeśli mi go podasz, prześlę Ci historię Twoich decyzji.',
      en: 'A random consent identifier (consent_id) stored in your browser, the time of the decision by your browser’s clock and the time the server stored it, the policy version, a hash of the banner text shown when you decided, the version of the site code, the button used (accept all, reject all, save settings), your choice for each category, the page language and the type of decision (first choice, change, withdrawal). No IP address, no browser details and no device fingerprint. You can see your consent ID in the privacy settings. If you send it to me, I will send you the history of your decisions.',
    },
    bases: [
      {
        basis: 'legal-obligation',
        explanation: {
          pl: 'RODO wymaga, żebym umiała wykazać, że osoba wyraziła zgodę (art. 7 ust. 1 RODO). Odmowę zapisuję tak samo, żeby wynik był rzetelny.',
          en: 'The GDPR requires me to be able to demonstrate that a person consented (Article 7(1) GDPR). Refusals are recorded the same way, so the record is complete.',
        },
      },
    ],
    retention: {
      pl: '3 lata od decyzji, czyli okres, w którym można dochodzić roszczeń związanych ze zgodą. Wpis zostaje także po wycofaniu zgody, bo dowodzi, jakie były Twoje wcześniejsze decyzje. Potem codzienne zadanie na serwerze usuwa go automatycznie.',
      en: '3 years from the decision, the period in which claims related to consent can be pursued. The record stays after you withdraw consent, because it proves what your earlier decisions were. After that, a daily job on the server deletes it automatically.',
    },
    recipients: ['cloudflare'],
  },
  {
    id: 'preferences',
    purpose: {
      pl: 'Zapamiętanie wybranego motywu między wizytami',
      en: 'Remembering the theme you chose between visits',
    },
    data: {
      pl: 'Tylko wybrany motyw (jasny albo ciemny), zapisany w Twojej przeglądarce. Ten zapis nie trafia na serwer ani do nikogo innego. Jeśli osobno zgodzisz się na Statystyki, obejmują one także informację, czy używasz jasnego, czy ciemnego motywu.',
      en: 'Only the theme you chose (light or dark), stored in your browser. This record is not sent to the server or anyone else. If you separately consent to Statistics, they also include whether you use the light or the dark theme.',
    },
    bases: [
      {
        basis: 'consent',
        explanation: {
          pl: 'Motyw jest zapamiętywany między wizytami dopiero po Twojej zgodzie na Preferencje. Bez niej obowiązuje do zamknięcia przeglądarki.',
          en: 'The theme is remembered between visits only after you consent to Preferences. Without it, the theme lasts until you close the browser.',
        },
      },
    ],
    consentCategory: 'preferences',
    retention: {
      pl: 'Do wycofania zgody na Preferencje albo wyczyszczenia danych strony w przeglądarce.',
      en: 'Until you withdraw consent to Preferences or clear the site data in your browser.',
    },
    recipients: [],
  },
  {
    id: 'statistics',
    purpose: {
      pl: 'Statystyki korzystania ze strony i jej szybkości (Google Analytics 4 i BigQuery)',
      en: 'Statistics on how the site is used and how fast it is (Google Analytics 4 and BigQuery)',
    },
    data: {
      pl: 'Pseudonimowy identyfikator z cookie, odwiedzone podstrony, zdarzenia z planu pomiaru (np. rozwinięcie szczegółów doświadczenia, zmiana motywu), szybkość strony na Twoim urządzeniu (czas wczytania, czas reakcji na kliknięcie, stabilność układu), ogólne dane o urządzeniu i przeglądarce, przybliżona lokalizacja i źródło wejścia. Raz dziennie Google kopiuje te zdarzenia do mojej bazy BigQuery w Unii Europejskiej. Widzę tam pojedyncze zdarzenia z pseudonimowym identyfikatorem, bez imienia, adresu e-mail i adresu IP. Potrzebuję ich, żeby policzyć to, czego nie pokazują gotowe raporty, np. co dzieje się w trakcie jednej wizyty. Publikuję tylko zestawienia. Nie łączę tych danych z Twoją tożsamością i nie używam ich do reklam.',
      en: 'A pseudonymous identifier from a cookie, the pages visited, the events of the measurement plan (such as opening experience details or switching the theme), the speed of the site on your device (loading time, reaction time to a click, layout stability), general device and browser data, approximate location and how you arrived. Once a day Google copies these events to my BigQuery database in the European Union. There I see individual events with a pseudonymous identifier, without a name, email address or IP address. I need them to work out what the ready-made reports do not show, such as what happens during one visit. I publish totals only. I do not link this data to your identity and do not use it for advertising.',
    },
    bases: [
      {
        basis: 'consent',
        explanation: {
          pl: 'Google Analytics ładuje się dopiero po Twojej zgodzie na Statystyki. Bez niej strona nie łączy się z Google.',
          en: 'Google Analytics loads only after you consent to Statistics. Without it the site does not connect to Google.',
        },
      },
    ],
    consentCategory: 'statistics',
    retention: {
      pl: 'Dane o zdarzeniach Google Analytics usuwa po 2 miesiącach, a kopia w BigQuery wygasa automatycznie po 60 dniach. Zostają tylko zbiorcze wyniki, bez identyfikatorów. Cookies wygasają po 13 miesiącach albo znikają, gdy wycofasz zgodę.',
      en: 'Google Analytics deletes event-level data after 2 months, and the copy in BigQuery expires automatically after 60 days. Only aggregate results without identifiers remain. The cookies expire after 13 months or are removed when you withdraw consent.',
    },
    recipients: ['google-analytics', 'google-cloud'],
  },
  {
    id: 'first-party-statistics',
    purpose: {
      pl: 'Własne statystyki strony, do porównania z Google Analytics 4',
      en: 'The site’s own statistics, compared with Google Analytics 4',
    },
    data: {
      pl: 'Przeglądarka wysyła do mojego serwera nazwę zdarzenia z planu pomiaru (np. wyświetlenie strony), adres podstrony i parametry z zamkniętej listy (np. język, motyw), bez pomiarów szybkości. Zapisuję tylko dzienne liczniki, bez identyfikatora, adresu IP, danych urządzenia i godziny, więc nie da się z nich odczytać zachowania pojedynczej osoby. Nic nie jest zapisywane w Twoim urządzeniu.',
      en: 'The browser sends my server the name of an event from the measurement plan (such as a page view), the page address and parameters from a closed list (such as the language and theme), without the speed measurements. I store only daily counts, with no identifier, IP address, device data or time of day, so they cannot show what any one person did. Nothing is stored on your device.',
    },
    bases: [
      {
        basis: 'consent',
        explanation: {
          pl: 'Liczniki działają tylko po Twojej zgodzie na Statystyki, tej samej co Google Analytics, i przestają działać od razu po jej wycofaniu.',
          en: 'The counts run only after you consent to Statistics, the same consent as Google Analytics, and stop as soon as you withdraw it.',
        },
      },
    ],
    consentCategory: 'statistics',
    retention: {
      pl: 'Dzienne liczniki usuwam automatycznie po 25 miesiącach.',
      en: 'Daily counts are deleted automatically after 25 months.',
    },
    recipients: ['cloudflare'],
  },
  {
    id: 'recordings',
    purpose: {
      pl: 'Nagrania sesji i mapy ciepła (Mouseflow)',
      en: 'Session recordings and heatmaps (Mouseflow)',
    },
    data: {
      pl: 'Ruchy myszy, kliknięcia, przewijanie i odwiedzone podstrony w trakcie jednej wizyty, ogólne dane o urządzeniu i przeglądarce oraz przybliżona lokalizacja. Tekst wpisywany w pola nie jest nagrywany. Oglądam pojedyncze nagrania, żeby znaleźć miejsca, w których strona sprawia trudność, i nie łączę ich z Twoją tożsamością.',
      en: 'Mouse movements, clicks, scrolling and the pages visited during one visit, general device and browser data and approximate location. Text typed into fields is not recorded. I watch individual recordings to find where the site is hard to use, and I do not link them to your identity.',
    },
    bases: [
      {
        basis: 'consent',
        explanation: {
          pl: 'Mouseflow ładuje się dopiero po Twojej osobnej zgodzie na nagrania sesji. Zgoda na Statystyki go nie uruchamia.',
          en: 'Mouseflow loads only after your separate consent to session recordings. Consent to Statistics does not start it.',
        },
      },
    ],
    consentCategory: 'recordings',
    retention: {
      pl: 'Nagrania i mapy ciepła są usuwane po miesiącu. Cookie mf_user wygasa po 90 dniach albo znika, gdy wycofasz zgodę.',
      en: 'Recordings and heatmaps are deleted after one month. The mf_user cookie expires after 90 days or is removed when you withdraw consent.',
    },
    recipients: ['mouseflow'],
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
      pl: 'Do zakończenia rozmowy, a potem 3 lata od ostatniej wiadomości, na wypadek ewentualnych roszczeń lub wznowienia rozmowy. Po tym czasie skrypt uruchamiany co tydzień przenosi wiadomości wymienione przez adres kontaktowy do kosza, a Gmail usuwa je z kosza na stałe po 30 dniach. Możesz poprosić o wcześniejsze usunięcie.',
      en: 'Until the conversation ends and then for 3 years from the last message, in case of claims or a follow-up. After that, a script that runs every week moves the messages exchanged through the contact address to the trash, and Gmail deletes them permanently 30 days later. You can ask me to delete it sooner.',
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
      pl: 'Fragment rekomendacji, ogólne określenie naszej relacji zawodowej (np. przełożony, współpraca w zespole) i data. Na stronie nie publikuję imion, nazwisk, stanowisk, nazw firm ani zdjęć. Podpis cytatu prowadzi do rekomendacji na LinkedIn, gdzie autorki i autorzy są podpisani tak, jak sami je opublikowali.',
      en: 'An excerpt from the recommendation, a general description of our working relationship (for example, manager or teammate) and the date. On this site I publish no names, job titles, employers or photos. The caption links to the recommendations on LinkedIn, where the authors appear as they chose to publish them.',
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

/**
 * True once any purpose relies on consent. The consent banner, the footer link
 * and the consent-related policy texts appear only then.
 */
export const usesConsent = processingActivities.some((activity) =>
  activity.bases.some(({ basis }) => basis === 'consent'),
);
