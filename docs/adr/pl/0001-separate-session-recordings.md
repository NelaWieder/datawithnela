---
id: '0001'
title: 'Nagrania sesji oddzielone od statystyk'
summary: 'Zgoda na statystyki nie oznacza zgody na nagrywanie tego, jak ktoś korzysta ze strony. Dlatego nagrania sesji mają osobną zgodę, a bez niej ich skrypt w ogóle się nie ładuje.'
status: accepted
date: 2026-12-15
topic: consent
---

# ADR-0001: Nagrania sesji oddzielone od statystyk

## Kontekst

Większość wdrożeń wrzuca nagrania sesji i mapy ciepła do tej samej kategorii co statystyki. To dwa różne poziomy ingerencji w prywatność. Statystyki mówią, ile osób otworzyło stronę i co kliknęły. Nagranie odtwarza ruchy kursora, przewijanie i kolejne kroki jednej osoby, więc ujawnia o niej znacznie więcej. Zgoda, która ma być świadoma i konkretna (art. 4 pkt 11 RODO), nie powinna łączyć obu celów w jednym przełączniku.

Pierwotnie planowałam Microsoft Clarity, które odczytuje zgodę na statystyki przeznaczoną dla Google. Taka zgoda włączyłaby więc także nagrania. Narzędziem jest dziś Mouseflow (ADR-0006), a zasada została ta sama.

## Decyzja

- Nagrania sesji i mapy ciepła mają osobną kategorię zgody.
- **Twarda blokada:** bez zgody na tę kategorię skrypt do nagrań nie jest pobierany. Zgoda na Statystyki go nie uruchamia.
- Wycofanie zgody jest tak samo proste jak jej udzielenie. Kończy nagranie i usuwa cookies Mouseflow.

## Rozważane alternatywy

- **Jedna kategoria „Statystyki”.** Prostszy baner, ale odwiedzający nie może przyjąć samych statystyk.
- **Skrypt ładowany zawsze, w trybie ograniczonym bez zgody.** Mniej kodu, ale narzędzie do nagrań działałoby u osób, które odmówiły.
- **Brak nagrań.** Najbezpieczniejsze, ale Lab ma pokazać, jak wdrożyć takie narzędzie odpowiedzialnie.

## Konsekwencje i kompromisy

- Odwiedzający ma w banerze jedną decyzję więcej.
- Nagrań będzie mniej. Przy takim ruchu służą do jakościowego wglądu, nie do statystyki.

## Jak to sprawdzamy

Testy w `tests/consent.spec.ts`:

- odmowa albo zgoda tylko na Statystyki: zero żądań do domen Mouseflow,
- zgoda na nagrania: skrypt się ładuje, a po wycofaniu zgody nie ładuje się przy kolejnej odsłonie.
