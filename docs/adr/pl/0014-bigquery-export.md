---
id: '0014'
title: 'Zdarzenia z GA4 w BigQuery, przechowywane 60 dni'
summary: 'Google Analytics odpowiada na typowe pytania, ale nie na każde pytanie o tę stronę. Codzienna kopia zdarzeń w bazie w UE pozwala mi zadawać własne w SQL. Kopia sama usuwa się po 60 dniach.'
status: accepted
date: 2026-12-23
featured: false
---

# ADR-0014: Zdarzenia z GA4 w BigQuery, przechowywane 60 dni

## Kontekst

Raporty GA4 pokazują gotowe sumy. Nie mówią na przykład, które części CV ktoś
otworzył w ramach jednej wizyty ani ile odsłon GA4 gubi względem własnych
liczników strony (ADR-0009). Do tego potrzebne są pojedyncze zdarzenia.

GA4 potrafi bezpłatnie kopiować zdarzenia do BigQuery, bazy danych Google. Kopia
zaczyna się w dniu włączenia, a wcześniejsze zdarzenia nigdy do niej nie trafiają.
Pierwotny plan stawiał server-side GTM na pierwszym miejscu, więc każdy tydzień
jego budowy byłby tygodniem utraconych danych.

## Decyzja

- Eksport włączam zaraz po sprawdzeniu GA4 na produkcji, przed server-side GTM.
- BigQuery działa w trybie **sandbox**, bez karty płatniczej. Tabele wygasają po
  60 dniach, co odpowiada 2 miesiącom ustawionym w GA4 i nie wymaga osobnego
  zadania.
- Lokalizacja **EU** (Belgia lub Holandia), tylko eksport dzienny, bez eksportu
  na bieżąco i bez identyfikatorów reklamowych.
- Dłużej przechowuję i publikuję tylko zbiorcze wyniki. Grup mniejszych niż
  10 sesji nie publikuję, bo przy małym ruchu mogłyby wskazać pojedynczą wizytę.
- Cel i zgoda się nie zmieniają (Statystyki), ale dochodzi nowy odbiorca danych.
  Polityka opisuje go od wersji 3.0, razem z pomiarem szybkości (ADR-0013), więc
  strona pyta o zgodę raz, a nie dwa razy.

## Rozważane alternatywy

- **Najpierw server-side GTM.** Pierwotna kolejność. Na tej stronie niewiele
  poprawi (jeden odbiorca, brak reklam), a opóźnia jedyne dane, których nie da się
  później odzyskać.
- **BigQuery z włączonymi płatnościami.** Pozwala na eksport na bieżąco, usuwanie
  pojedynczych wierszy i dłuższe przechowywanie, ale wymaga karty i znosi
  automatyczną granicę kosztów i czasu przechowywania.
- **Tylko Eksploracje w GA4.** Bez nowego odbiorcy, ale też bez połączenia
  zdarzeń z własnymi licznikami i bez SQL, który ktoś inny może sprawdzić.

## Konsekwencje i kompromisy

- Widzę pojedyncze zdarzenia z pseudonimowym identyfikatorem, a nie tylko sumy.
  Polityka mówi to wprost.
- Sandbox nie pozwala usuwać pojedynczych wierszy. Gdy ktoś poprosi o usunięcie
  swoich zdarzeń, usuwam całe tabele z dni jego wizyt.
- Skopiowanie tabeli w BigQuery zaczyna nowy okres 60 dni, więc surowych zdarzeń
  nie kopiuję, zapisuję tylko agregaty.
- W danych nie ma osób, które odmówiły zgody na Statystyki. Wskaźnik akceptacji
  nadal liczę z rejestru zgód w D1 (ADR-0003).
- Pomoc Google nie jest spójna w tym, czy eksport wymaga metody płatności. Jeśli
  bez niej nie ruszy, wracam do tej decyzji, zamiast dodawać kartę.

## Jak to sprawdzamy

- `tests/policy.test.ts`: polityka nie może wymienić odbiorcy bez celu, a nowy
  odbiorca wymaga nowej wersji głównej.
- [Instrukcja BigQuery](https://github.com/NelaWieder/datawithnela/blob/main/docs/bigquery-setup.md)
  zawiera ręczne sprawdzenia: lokalizację, datę wygaśnięcia i zapytanie, które
  pokazuje, że każde zdarzenie ma zgodę i należy do planu pomiaru.
