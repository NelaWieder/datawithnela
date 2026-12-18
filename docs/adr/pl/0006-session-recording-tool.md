---
id: '0006'
title: 'Wybór narzędzia do nagrań sesji: nie Microsoft Clarity'
summary: 'Nagrania nie mogą zasilać niczyich profili reklamowych. Warunki Clarity pozwalają na to Microsoftowi, dlatego strona użyje narzędzia, które przetwarza dane wyłącznie na moje polecenie, albo nie będzie nagrań wcale.'
status: proposed
date: 2026-12-18
featured: false
---

# ADR-0006: Wybór narzędzia do nagrań sesji: nie Microsoft Clarity

## Kontekst

ADR-0001 daje nagraniom sesji osobną zgodę i zakładał Microsoft Clarity jako
narzędzie. Przed wdrożeniem (Release 3) przeczytałam warunki korzystania z
Clarity. Punkt 4.4(c) mówi, że właściciel strony i Microsoft są
**niezależnymi administratorami** danych osobowych, że żadna ze stron nie jest
podmiotem przetwarzającym i że Microsoft może używać danych zebranych przez
Clarity w dowolnym celu zgodnym z jego polityką prywatności, w tym do
tworzenia profili użytkowników na potrzeby m.in. reklamy. Strona musi też
informować, że Microsoft zbiera dane na potrzeby Microsoft Advertising.

Osoba, która zgadza się na nagranie jednej wizyty na stronie-CV, nie
spodziewa się, że to nagranie zasili profile reklamowe. Na takie użycie
trzeba by prosić o osobną, wyraźną zgodę, a Lab istnieje po to, żeby pokazać
coś odwrotnego: pomiar, w którym każdy odbiorca danych działa na polecenie
właścicielki strony.

Wymagania wobec narzędzia:

1. Przetwarza dane jako **podmiot przetwarzający** na podstawie umowy
   powierzenia (art. 28 RODO), a nie we własnych celach.
2. Dane są przechowywane w UE, a dostęp spoza EOG ma zabezpieczenia
   transferu.
3. Darmowy plan wystarcza przy ruchu tej strony (budżet: zero).
4. Skrypt da się całkowicie zablokować do czasu zgody (twarda blokada,
   ADR-0001), a treść strony jest maskowana.
5. Bez własnego serwera (VPS odrzucony w CLAUDE.md).

## Decyzja (propozycja)

- **Microsoft Clarity odpada** dla tej strony.
- Pierwsza kandydatka: **Mouseflow** (plan darmowy: 500 sesji miesięcznie,
  miesiąc historii danych; dane klientów z UE przechowywane w UE; umowa
  powierzenia). To narzędzie wyspecjalizowane w nagraniach i mapach ciepła, a
  miesiąc przechowywania przy tym ruchu jest zaletą dla prywatności, nie
  ograniczeniem.
- Druga kandydatka: **PostHog Cloud EU** (plan darmowy: 5000 nagrań
  miesięcznie; chmura UE wybierana przy rejestracji; PostHog, Inc. działa
  jako podmiot przetwarzający na podstawie umowy powierzenia, z EU-US Data
  Privacy Framework i standardowymi klauzulami umownymi).
- Dopóki wybór nie zapadnie, baner nie pokazuje kategorii nagrań:
  przełącznik dla narzędzia, którego nie ma, nie byłby uczciwy.

Przed wdrożeniem aktualna umowa powierzenia, lista podwykonawców, cookies i
mechanizm zgody wybranego dostawcy są sprawdzane na jego stronach i
zapisywane w `src/data/vendors.ts`.

## Rozważane alternatywy

| Opcja                               | Rola w RODO                                           | Gdzie dane                                        | Plan darmowy                   | Ocena                                                         |
| :---------------------------------- | :---------------------------------------------------- | :------------------------------------------------ | :----------------------------- | :------------------------------------------------------------ |
| Microsoft Clarity                   | Niezależny administrator; dozwolone profile reklamowe | Centra danych Microsoftu                          | Bez limitu                     | Odrzucona: sprzeczna z celem strony                           |
| Mouseflow                           | Podmiot przetwarzający (umowa)                        | UE dla klientów z UE; wsparcie przez spółkę w USA | 500 sesji/mies., 1 miesiąc     | Pierwsza kandydatka                                           |
| PostHog Cloud EU                    | Podmiot przetwarzający (umowa, PostHog, Inc.)         | Chmura UE; podwykonawcy w USA (DPF/SCC)           | 5000 nagrań/mies.              | Druga kandydatka; to też platforma analityki produktowej      |
| Hotjar (Contentsquare)              | Podmiot przetwarzający                                | Irlandia                                          | Plan darmowy w Contentsquare   | Platforma marketingowa szersza, niż potrzeba                  |
| Własny serwer (OpenReplay, PostHog) | Brak strony trzeciej                                  | Własny serwer                                     | Oprogramowanie tak, serwer nie | Najlepsze dla prywatności, ale wymaga serwera (VPS odrzucony) |
| Bez nagrań                          | Brak                                                  | Brak                                              | nie dotyczy                    | Zawsze do przyjęcia; Lab wyjaśniłby wtedy dlaczego            |

## Konsekwencje i kompromisy

- Release 3 czeka na wybór; Release 2 wychodzi z dwiema kategoriami.
- U obu kandydatek zostaje spółka z USA albo dostęp wsparcia z USA, więc
  polityka wskaże zabezpieczenia transferu, tak jak przy Cloudflare i Google.
- Przy tym ruchu nagrania służą wnioskom jakościowym (użyteczność), a nie
  statystyce. Mały darmowy limit wystarczy.

## Jak to sprawdzamy

Po wyborze narzędzia ADR-0001 i ten zapis zostaną przyjęte razem z testami
Release 3: zgoda tylko na Statystyki oznacza zero żądań do domen narzędzia
do nagrań; zgoda na nagrania ładuje jego skrypt; po wycofaniu zgody kolejna
odsłona niczego nie ładuje. Rola prawna dostawcy i transfery są sprawdzane
w jego aktualnych warunkach przed zmianą polityki.
