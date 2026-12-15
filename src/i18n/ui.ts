export const languages = ['pl', 'en'] as const;
export type Lang = (typeof languages)[number];

export function isLang(value: string | undefined): value is Lang {
  return languages.includes(value as Lang);
}

/** Interface texts. Content texts live in src/content/*.yaml. */
export const ui = {
  pl: {
    'meta.description':
      'Nela Wieder: Product & Digital Analytics, pomiar privacy-first, data governance i RODO. CV i Privacy & Analytics Lab.',
    'nav.skip': 'Przejdź do treści',
    'nav.main': 'Główna nawigacja',
    'nav.cv': 'CV',
    'nav.lab': 'Lab',
    'nav.language': 'English',
    'theme.toLight': 'Włącz jasny motyw',
    'theme.toDark': 'Włącz ciemny motyw',
    'section.about': 'O mnie',
    'section.competencies': 'Kompetencje',
    'section.projects': 'Wybrane projekty',
    'section.experience': 'Doświadczenie',
    'section.education': 'Wykształcenie',
    'section.certificates': 'Certyfikaty',
    'section.recommendations': 'Rekomendacje',
    'section.languages': 'Języki',
    'project.context': 'Kontekst',
    'project.question': 'Pytanie',
    'project.approach': 'Podejście',
    'project.outcome': 'Efekt',
    'project.tools': 'Narzędzia',
    'project.gallery': 'Zrzuty ekranu raportu',
    'gallery.close': 'Zamknij podgląd',
    'gallery.previous': 'Poprzedni zrzut',
    'gallery.next': 'Następny zrzut',
    'gallery.position': 'Zrzut {current} z {total}',
    'experience.more': 'Szczegóły',
    'certificates.all': 'Pełna lista certyfikatów',
    'certificates.expires': 'ważny do',
    'recommendations.more': 'Pozostałe rekomendacje',
    'recommendations.source': 'Pełne rekomendacje z nazwiskami autorów są na LinkedIn',
    'date.present': 'obecnie',
    'contact.email': 'E-mail',
    'contact.copy': 'Kopiuj adres',
    'contact.copied': 'Skopiowano',
    'contact.pdf': 'Pobierz CV (PDF)',
    'footer.rights': 'Treści: wszelkie prawa zastrzeżone. Kod: licencja MIT.',
    'footer.source': 'Kod źródłowy',
    'lab.decisions': 'Decyzje architektoniczne',
    'lab.adr': 'ADR',
    'lab.decided': 'Decyzja z',
    'lab.details': 'Pełne uzasadnienie: kontekst, alternatywy i testy',
    'lab.repository': 'Wszystkie ADR-y, także techniczne, są w repozytorium',
    'adr.status.proposed': 'propozycja',
    'adr.status.accepted': 'przyjęta',
    'adr.status.superseded': 'zastąpiona',
    'adr.status.deprecated': 'wycofana',
  },
  en: {
    'meta.description':
      'Nela Wieder: Product & Digital Analytics, privacy-first measurement, data governance and GDPR. CV and Privacy & Analytics Lab.',
    'nav.skip': 'Skip to content',
    'nav.main': 'Main navigation',
    'nav.cv': 'CV',
    'nav.lab': 'Lab',
    'nav.language': 'Polski',
    'theme.toLight': 'Switch to light theme',
    'theme.toDark': 'Switch to dark theme',
    'section.about': 'About',
    'section.competencies': 'Competencies',
    'section.projects': 'Selected projects',
    'section.experience': 'Experience',
    'section.education': 'Education',
    'section.certificates': 'Certificates',
    'section.recommendations': 'Recommendations',
    'section.languages': 'Languages',
    'project.context': 'Context',
    'project.question': 'Question',
    'project.approach': 'Approach',
    'project.outcome': 'Outcome',
    'project.tools': 'Tools',
    'project.gallery': 'Report screenshots',
    'gallery.close': 'Close preview',
    'gallery.previous': 'Previous screenshot',
    'gallery.next': 'Next screenshot',
    'gallery.position': 'Screenshot {current} of {total}',
    'experience.more': 'Details',
    'certificates.all': 'Full list of certificates',
    'certificates.expires': 'valid until',
    'recommendations.more': 'More recommendations',
    'recommendations.source':
      'Full recommendations with the authors’ names are on LinkedIn. Quotes translated from Polish.',
    'date.present': 'present',
    'contact.email': 'Email',
    'contact.copy': 'Copy address',
    'contact.copied': 'Copied',
    'contact.pdf': 'Download CV (PDF)',
    'footer.rights': 'Content: all rights reserved. Code: MIT License.',
    'footer.source': 'Source code',
    'lab.decisions': 'Architecture decisions',
    'lab.adr': 'ADR',
    'lab.decided': 'Decided on',
    'lab.details': 'Full reasoning: context, alternatives and tests',
    'lab.repository': 'All ADRs, including technical ones, are in the repository',
    'adr.status.proposed': 'proposed',
    'adr.status.accepted': 'accepted',
    'adr.status.superseded': 'superseded',
    'adr.status.deprecated': 'deprecated',
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type UiKey = keyof (typeof ui)['pl'];

export function useTranslations(lang: Lang) {
  return (key: UiKey): string => ui[lang][key];
}

/** Paths of the same page in each language, used by the language switch and hreflang. */
export const routes = {
  home: { pl: '/pl/', en: '/en/' },
  lab: { pl: '/pl/lab/', en: '/en/lab/' },
} as const satisfies Record<string, Record<Lang, string>>;

export type RouteKey = keyof typeof routes;
