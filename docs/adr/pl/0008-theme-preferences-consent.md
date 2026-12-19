---
id: '0008'
title: 'Motyw z ustawień systemu, zapamiętany tylko za zgodą'
summary: 'Strona sama dopasowuje jasny lub ciemny motyw do ustawień urządzenia, niczego nie zapisując. Wybór zmieniony ręcznie obowiązuje do końca wizyty, a między wizytami jest pamiętany tylko po zgodzie na Preferencje.'
status: accepted
date: 2026-12-19
featured: false
---

# ADR-0008: Motyw z ustawień systemu, zapamiętany tylko za zgodą

## Kontekst

Przełącznik motywu zapisywał wybór trwale w `localStorage` jako zapis
niezbędny. Taka kwalifikacja jest słaba: motyw nie jest konieczny do
działania strony. Grupa Robocza Art. 29 (opinia 04/2012, pkt 3.6) zwalnia ze
zgody ustawienia interfejsu wybrane przez użytkownika, ale co do zasady tylko
na czas sesji, chyba że użytkownik wyraźnie zgodzi się na dłuższe
przechowywanie.

Założenie projektu: dobre doświadczenie odwiedzającego bez ustępstw w
prywatności. Nie rezygnujemy z funkcji, tylko robimy ją z pełnym
poszanowaniem użytkownika.

## Decyzja

Trzy poziomy:

1. **Bez wyboru:** motyw wynika z `prefers-color-scheme`. Przeglądarka
   porównuje ustawienie systemu z CSS na urządzeniu. Nic nie jest zapisywane
   ani wysyłane, więc nie ma dostępu do urządzenia w rozumieniu art. 5 ust. 3
   ePrivacy (EDPB 2/2023, pkt 44).
2. **Ręczny wybór:** zapis w `sessionStorage`, kategoria Niezbędne. Znika po
   zamknięciu przeglądarki.
3. **Zgoda na Preferencje:** ten sam wybór zapisany także w `localStorage`.
   Odmowa lub wycofanie zgody od razu usuwa trwały zapis.

Nowa kategoria zgody „Preferencje” ma własny przełącznik i własne pole
`preferences` w dowodzie zgody (migracja `0003`).

## Rozważane alternatywy

- **Pozostawić trwały zapis jako niezbędny.** Najprostsze, ale z najsłabszym
  uzasadnieniem prawnym.
- **Tylko sesja, bez kategorii.** Zgodne z prawem i krótsze, ale gorsze
  doświadczenie dla osób, które wracają na stronę.
- **Wysyłać tryb do serwera (nagłówek `Sec-CH-Prefers-Color-Scheme`).**
  Odrzucone: to już dostęp do informacji z urządzenia, a nie daje nic, czego
  nie zrobi CSS.

## Konsekwencje i kompromisy

- Baner ma trzecią kategorię, więc jest odrobinę dłuższy.
- Osoba bez zgody na Preferencje wybiera motyw ponownie przy kolejnej wizycie.
  Domyślny motyw i tak odpowiada ustawieniom jej systemu.
- Parametr `theme_mode` trafia do GA4 tylko po zgodzie na Statystyki, tak jak
  wcześniej.

## Jak to sprawdzamy

- Test Playwright: bez zgody przełącznik zapisuje motyw tylko w
  `sessionStorage`.
- Test Playwright: po zgodzie na Preferencje motyw jest w `localStorage`, a po
  wycofaniu zgody znika.
- Test kontraktu: kolumny `consent_log` po wszystkich migracjach odpowiadają
  polom API.
