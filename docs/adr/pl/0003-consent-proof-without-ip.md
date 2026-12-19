---
id: '0003'
title: 'Dowód zgody bez IP i user-agenta'
summary: 'Każdą decyzję o zgodzie zapisujemy, żeby móc ją wykazać, ale bez adresu IP i danych przeglądarki. Gdy zapis się nie uda, strona i tak działa, a wybór odwiedzającego obowiązuje od razu.'
status: accepted
date: 2026-12-15
featured: true
---

# ADR-0003: Dowód zgody bez IP i user-agenta

## Kontekst

Administrator musi umieć wykazać, że osoba wyraziła zgodę (art. 7 ust. 1
RODO). Gotowe narzędzia do zgód często zapisują przy tym adres IP i
user-agenta, czyli dane, które pozwalają powiązać wpis z konkretną osobą i
same wymagają ochrony. Strona o prywatności nie powinna zbierać więcej
danych do udowodnienia zgody, niż potrzeba.

Zapis trafia do Cloudflare D1 przez `/api/consent`. Darmowy plan D1 ma
dzienny limit zapisów, a po jego przekroczeniu zapisy są odrzucane do
północy UTC. Awaria albo limit nie mogą zablokować strony.

## Decyzja

- Każda decyzja, także odmowa, to jeden wiersz w D1. Odpowiada na pytania
  z wytycznych EDPB 05/2020 (pkt 108) i listy kontrolnej ICO:
  - kto: losowy `consent_id` (UUID),
  - kiedy: czas decyzji według zegara przeglądarki i czas zapisu według
    zegara serwera, oba w UTC,
  - co osoba zobaczyła: wersja polityki i skrót treści banera, a dokładny
    tekst dla każdego skrótu jest zachowany w `docs/consent-banners/`,
  - jak: użyty przycisk (akceptuj wszystkie, odrzuć wszystkie, zapisz
    ustawienia) i commit Gita, z którego zbudowano stronę, czyli publiczny
    kod banera ze znacznikiem czasu (forma dowodu zalecana przez CNIL),
  - co wybrała: stan każdej kategorii, język i rodzaj akcji (pierwszy
    wybór, zmiana, wycofanie).
- Samo wskazanie na poprawną konfigurację strony nie wystarcza jako dowód
  (EDPB, pkt 108), dlatego zapisujemy wersję tekstu i kodu.
- **Bez IP, user-agenta i fingerprintu.** `consent_id` jest danymi
  pseudonimowymi: odwiedzający widzi go w ustawieniach prywatności i może
  się na niego powołać.
- Wybór (także odmowa) obowiązuje 6 miesięcy, potem strona pyta ponownie
  (dobra praktyka CNIL).
- Retencja dowodu 3 lata od decyzji, także po wycofaniu zgody. Dowód musi
  istnieć tak długo, jak można dochodzić roszczeń lub prowadzić
  postępowanie dotyczące zgody (wytyczne DSK, Orientierungshilfe Werbung,
  pkt 3.7). Podstawą przechowywania jest art. 6 ust. 1 lit. c w zw. z art. 7
  ust. 1 RODO, nie sama zgoda. Potem wiersze usuwa zadanie cron.
- **Fail-open dla odwiedzającego:** gdy `/api/consent` nie odpowie, wybór
  zapisuje się lokalnie i od razu działa. Odmowa działa zawsze, niezależnie
  od API. Wpis dostaje znacznik „oczekuje” i jedną ponowną próbę przy
  kolejnej odsłonie.
- Endpoint chronią: walidacja schematem Zod, sprawdzenie nagłówka `Origin`,
  reguła rate limiting w Cloudflare WAF i idempotencja po parze
  `consent_id` + czas decyzji.

## Rozważane alternatywy

- **Zapis z IP i user-agentem.** Częsta praktyka, ale to dodatkowe dane
  osobowe bez wyraźnej potrzeby. Pseudonimowy identyfikator wystarcza, by
  powiązać decyzję z przeglądarką, która ją podjęła.
- **Brak zapisu po stronie serwera.** Najprostsze, ale bez dowodu zgody.
- **Fail-closed: blokada strony do czasu zapisu.** Dowód byłby pełniejszy,
  ale awaria D1 odcięłaby odwiedzających od CV.

## Konsekwencje i kompromisy

- Przy awarii API albo po wyczerpaniu limitu powstaje luka w dowodach. To
  znane i opisane ryzyko, ograniczone jedną ponowną próbą.
- `consent_id` nie identyfikuje osoby, więc nie udowodni, kto dokładnie
  wyraził zgodę. Udowadnia, że dana przeglądarka podjęła daną decyzję przy
  danej wersji banera, i to wystarcza do wykazania zgody.
- Wskaźnik akceptacji liczymy z D1, bo GA4 w trybie Basic nie widzi odmów
  (ADR-0002).

## Jak to sprawdzamy

Decyzja przyjęta w Release 2. Testy w CI:

- test kontraktu (`tests/consent-contract.test.ts`): kolumny tabeli w D1
  są dokładnie polami, które przyjmuje API, i żadna nie może przechowywać
  IP, user-agenta ani odcisku przeglądarki,
- testy API (`worker/consent.test.ts`): nieznane pola, błędne wartości,
  obcy `Origin` i daty spoza okresu przechowywania są odrzucane, a
  zapisane wartości nie zawierają IP ani user-agenta z nagłówków żądania,
- testy fail-open (`tests/consent.spec.ts`): przy błędzie `/api/consent`
  baner się zamyka, wybór działa od razu, a wpis jest ponawiany dokładnie
  raz przy kolejnej odsłonie.
