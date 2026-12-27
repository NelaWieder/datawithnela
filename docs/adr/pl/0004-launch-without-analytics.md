---
id: '0004'
title: 'Najpierw strona bez analityki, potem pomiar warstwami'
summary: 'Najpierw powstała strona, która niczego nie mierzy i sama z siebie niczego nie zapisuje w urządzeniu. Każde narzędzie pomiarowe dochodzi osobno, razem z mechanizmem zgody i testem, który to potwierdza.'
status: accepted
date: 2026-12-15
topic: measurement
---

# ADR-0004: Najpierw strona bez analityki, potem pomiar warstwami

**Aktualizacja (22.12.2026):** Release 1 powstał bez analityki, ale nie został
opublikowany osobno. Kolejne warstwy dochodziły przed publikacją, więc zdania
poniżej o pierwszych tygodniach bez danych opisują pierwotny plan. Gotowe są
zgoda i GA4, nagrania sesji (Mouseflow zamiast Clarity, ADR-0006) oraz własne
liczniki i dziennik agentów AI. Przed nami server-side GTM i BigQuery. Zapis
motywu działa dziś według ADR-0008.

## Kontekst

Strona ma pokazywać, jak projektuję pomiar w modelu privacy-first. Najszybsza
droga do pierwszych danych to wkleić tag GA4 i gotowy baner cookies w dniu
publikacji. Taki skrót przenosi jednak do projektu dokładnie te problemy,
które w pracy pomagam rozwiązywać:

- gotowy baner obsługiwany przez GTM uruchamia kontener, zanim odwiedzający
  zdecyduje, więc pierwsze żądania do domen Google wychodzą bez zgody,
- bez zapisu decyzji po stronie serwera nie da się wykazać zgody (art. 7
  ust. 1 RODO),
- kilka narzędzi dodanych naraz utrudnia sprawdzenie, które z nich zapisuje
  coś w urządzeniu i na jakiej podstawie (art. 399 Prawa komunikacji
  elektronicznej, art. 5 ust. 3 dyrektywy ePrivacy).

Na starcie strona ma też bardzo mały ruch, więc dane z pierwszych tygodni i
tak nie pozwoliłyby wyciągnąć wniosków.

## Decyzja

- Release 1 publikuje CV w dwóch językach **bez żadnej analityki**: bez
  tagów, pikseli, skryptów stron trzecich i własnych zdarzeń.
- Jedyny zapis w urządzeniu to wybrany motyw (`localStorage`), i to dopiero
  wtedy, gdy odwiedzający sam przełączy motyw. Domyślnie strona korzysta z
  ustawień systemu i niczego nie zapisuje.
- Strona nie wysyła żadnych żądań poza własną domenę. Fonty są hostowane
  lokalnie.
- Pomiar dochodzi kolejnymi warstwami, a każda ma własny release, ADR i test:
  zgoda i GA4 w trybie Basic (R2), Microsoft Clarity z osobną zgodą (R3),
  server-side GTM (R4), analiza w BigQuery (R5), własna analityka i dziennik
  agentów AI (R6).

## Rozważane alternatywy

- **GA4 z gotowym banerem od pierwszego dnia.** Daje dane od początku, ale
  przy tak małym ruchu ich wartość jest niewielka, a ryzyko prawne i
  wizerunkowe realne. Strona o zaufaniu do danych nie może zaczynać od
  pomiaru, którego nie umie uzasadnić.
- **Cloudflare Web Analytics.** Nie używa cookies, ale dodaje skrypt
  ładowany z zewnętrznej domeny i kolejnego dostawcę do opisania. Wolę
  zacząć od stanu, w którym strona niczego nie wysyła, i dodawać narzędzia
  świadomie.
- **Brak pomiaru na stałe.** Najprostsze, ale Lab ma pokazywać, jak pomiar
  zbudować dobrze, a nie jak go uniknąć.

## Konsekwencje i kompromisy

- Przez pierwsze tygodnie nie wiem, kto odwiedza stronę ani które sekcje
  czyta. Ogólny wolumen ruchu widać w panelu Cloudflare, który zlicza
  żądania po stronie serwera, bez kodu w przeglądarce.
- Nie będzie punktu odniesienia sprzed wdrożenia zgody. Przy tym ruchu
  porównanie i tak nie byłoby wiarygodne statystycznie.
- Każdy kolejny release musi zachować obietnicę z R1 dla osób, które nie
  wyrażą zgody: zero zapisów poza kategorią Niezbędne i zero żądań do domen
  analitycznych.

## Jak to sprawdzamy

- Test Playwright `tests/privacy.spec.ts` uruchamiany w CI przy każdej
  zmianie: na `/pl/` i `/en/` przed jakąkolwiek interakcją nie ma cookies,
  wpisów w `localStorage` ani `sessionStorage` i żadnych żądań do innych
  domen. Po przełączeniu motywu jedynym zapisem jest klucz `theme`.
- Test był sprawdzony negatywnie: celowo dodany zapis do `localStorage`
  powoduje czerwony wynik.
