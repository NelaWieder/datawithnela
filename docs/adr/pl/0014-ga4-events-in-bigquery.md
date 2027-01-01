---
id: '0014'
title: 'Zdarzenia z GA4 kopiowane do BigQuery na 60 dni'
summary: 'Gotowe raporty nie odpowiadają na każde pytanie o stronę. Dzienna kopia zdarzeń trafia do mojej bazy w UE, tylko od osób, które zgodziły się na Statystyki, i znika po 60 dniach.'
status: accepted
date: 2026-12-23
topic: measurement
---

# ADR-0014: Zdarzenia z GA4 kopiowane do BigQuery na 60 dni

## Kontekst

Raporty GA4 pokazują sumy, ale część pytań wymaga pojedynczych zdarzeń: co
dzieje się w trakcie jednej wizyty, ile odsłon GA4 gubi względem własnych
liczników strony (ADR-0009) albo które wyniki szybkości wysłały się dwa razy
(ADR-0013). Google potrafi kopiować zdarzenia do BigQuery, czyli bazy, którą
odpytuje się w SQL. Nie kopiuje jednak zdarzeń sprzed włączenia eksportu, więc
późniejszy start oznacza dane, których nie da się odzyskać.

Ta kopia zmienia też coś dla odwiedzających. W BigQuery widzę pojedyncze
zdarzenia z pseudonimowym identyfikatorem, a nie tylko sumy.

## Decyzja

- GA4 raz dziennie eksportuje zdarzenia do BigQuery. Baza jest w UE.
- Kopia wygasa po 60 dniach, czyli po podobnym czasie jak 2 miesiące ustawione
  w GA4.
- Korzystam z darmowego trybu BigQuery (sandbox), bez karty płatniczej. Nic nie
  kosztuje i nie może naliczyć opłaty.
- Celem nadal są Statystyki, więc nie ma nowej kategorii zgody. Nowy jest
  odbiorca i wgląd w pojedyncze zdarzenia, więc mówią o tym baner i polityka.
  Są opublikowane przed włączeniem eksportu.
- Zmiana jest częścią polityki 3.0, razem z pomiarem szybkości (ADR-0013),
  dzięki czemu strona pyta o zgodę raz, a nie dwa razy.
- Publikuję tylko sumy i nigdy dla grup mniejszych niż 10 sesji.

## Rozważane alternatywy

- **Tylko raporty i eksploracje GA4.** Bez dodatkowej kopii danych, ale też bez
  SQL, bez porównania dwóch źródeł i z ograniczonym wglądem w pojedyncze wizyty.
- **BigQuery po server-side GTM.** Taka była pierwotna kolejność wydań.
  Przepadłoby kilka tygodni zdarzeń, których nie da się później wyeksportować.
- **Płatny projekt z eksportem na bieżąco.** Dane po kilku minutach, ale
  potrzebna jest karta, a ta strona nie potrzebuje danych częściej niż raz
  dziennie.

## Konsekwencje i kompromisy

- Dane o zdarzeniach są w jeszcze jednym miejscu i obejmuje je kolejna umowa.
- Tabele znikają po 60 dniach, więc każdy wynik wart zachowania trzeba zapisać
  jako sumę. Surowych zdarzeń nie kopiuję, bo kopia zaczyna nowe 60 dni.
- Sandbox nie pozwala usuwać pojedynczych wierszy. Prośba o usunięcie danych
  oznacza usunięcie całych tabel z danych dni.
- Strony pomocy Google nie są zgodne, czy eksport działa bez metody płatności.
  Jeśli nie zadziała, eksport zostaje wyłączony, poprawiam politykę i wracam do
  tej decyzji.

## Jak to sprawdzamy

- `tests/policy.test.ts`: Google Cloud jest wymieniony jako odbiorca, a polityka
  i baner mówią, gdzie jest kopia i jak długo.
- `tests/consent.spec.ts` i `tests/privacy.spec.ts`: przeglądarka nie łączy się
  z nową domeną i nie zapisuje niczego nowego.
- Ręcznie, po pierwszym eksporcie: zbiór danych jest w lokalizacji `EU`, tabele
  wygasają po 60 dniach, a każde zdarzenie ma zgodę na statystyki
  (`docs/bigquery-setup.md`).
