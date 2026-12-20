---
id: '0001'
title: 'Nagrania sesji oddzielone od statystyk'
summary: 'Zgoda na statystyki nie oznacza zgody na nagrywanie tego, jak ktoś korzysta ze strony. Dlatego nagrania sesji mają osobną zgodę, a bez niej ich skrypt w ogóle się nie ładuje.'
status: accepted
date: 2026-12-15
featured: true
---

# ADR-0001: Nagrania sesji oddzielone od statystyk

## Kontekst

Większość wdrożeń wrzuca nagrania sesji i mapy ciepła do tej samej kategorii
co statystyki. To dwa różne poziomy ingerencji w prywatność. Statystyki
mówią, ile osób otworzyło stronę i co kliknęły. Nagranie odtwarza ruchy
kursora, przewijanie i kolejne kroki jednej osoby, więc ujawnia o niej
znacznie więcej. Zgoda, która ma być świadoma i konkretna (art. 4 pkt 11
RODO), nie powinna łączyć obu celów w jednym przełączniku.

Do nagrań planujemy Microsoft Clarity. Ma ono dwie cechy, które utrudniają
rozdzielenie zgód:

- Clarity samo odczytuje sygnały Google Consent Mode, w tym
  `analytics_storage`. Zgoda na statystyki dla GA4 włączyłaby więc pełne
  działanie Clarity bez osobnej decyzji odwiedzającego.
- Przy odmowie Clarity nie wyłącza się, tylko przechodzi w tryb bez cookies
  z ograniczonym śledzeniem. Skrypt nadal działa w przeglądarce.

## Decyzja

- Nagrania sesji i mapy ciepła są osobną, trzecią kategorią zgody, obok
  kategorii Niezbędne i Statystyki.
- **Twarda blokada:** skrypt Clarity nie jest ładowany, dopóki odwiedzający
  nie zgodzi się na tę kategorię. Bez tej zgody przeglądarka nie wysyła
  żadnego żądania do domen Clarity.
- Po zgodzie przekazujemy Clarity decyzję przez jej Consent API
  (`consentv2`), żeby jej stan nie zależał od sygnałów przeznaczonych dla
  GA4.
- Clarity maskuje treść strony w trybie Strict.
- Wycofanie zgody jest tak samo proste jak jej udzielenie.

## Rozważane alternatywy

- **Jedna kategoria „Statystyki” dla GA4 i Clarity.** Prostszy baner, ale
  zgoda przestaje być konkretna, a odwiedzający nie może przyjąć samych
  statystyk.
- **Ładowanie Clarity zawsze i poleganie na jej trybie bez zgody.** Mniej
  kodu, ale skrypt nagrywający działałby u osób, które odmówiły.
- **Hotjar zamiast Clarity.** Ma podobną funkcję nagrań. Jedno narzędzie
  behawioralne wystarczy, a Clarity jest darmowe.
- **Brak nagrań.** Najbezpieczniejsze, ale Lab ma pokazać, jak wdrożyć
  narzędzie behawioralne odpowiedzialnie.

## Konsekwencje i kompromisy

- Baner ma trzy kategorie zamiast dwóch. To odrobinę więcej decyzji dla
  odwiedzającego, ale każda jest zrozumiała.
- Nagrań będzie mniej, bo wymagają osobnej zgody. Przyjmujemy to: przy
  takim ruchu nagrania służą do jakościowego wglądu, nie do statystyki.
- Logika zgody musi pilnować dwóch mechanizmów naraz: Google Consent Mode
  dla GA4 i Consent API dla Clarity.

## Jak to sprawdzamy

**Aktualizacja (19.12.2026):** decyzja przyjęta. Narzędziem do nagrań jest
Mouseflow zamiast Clarity (ADR-0006). Mouseflow nie czyta sygnałów Google
Consent Mode, więc pułapka opisana wyżej go nie dotyczy, ale zasada zostaje ta
sama: osobna zgoda i twarda blokada skryptu. Testy w `tests/consent.spec.ts`
sprawdzają ją dla Mouseflow („Clarity” poniżej oznacza dziś narzędzie do
nagrań).

Pierwotny warunek przyjęcia, test Playwright w CI:

- zgoda tylko na Statystyki: zero żądań do domen Clarity,
- odmowa wszystkiego: zero żądań do domen Clarity i Google,
- zgoda na nagrania: skrypt Clarity się ładuje, a po wycofaniu zgody nie
  ładuje się przy kolejnej odsłonie.
