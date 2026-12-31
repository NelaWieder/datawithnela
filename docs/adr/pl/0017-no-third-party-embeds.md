---
id: '0017'
title: 'Zero osadzonych treści innych firm'
summary: 'Osadzony film, mapa albo czcionka łączy przeglądarkę odwiedzającego z inną firmą, zanim ten cokolwiek kliknie. Ta strona niczego takiego nie osadza, a pilnują tego testy i blokada w przeglądarce.'
status: accepted
date: 2026-12-31
---

# ADR-0017: Zero osadzonych treści innych firm

## Kontekst

Strona od początku nie miała osadzonych treści, a czcionki pochodzą z mojej
domeny. Była to jednak praktyka, a nie zapisana zasada. Test prywatności
otwierał strony, ale ich nie przewijał, więc nie zauważyłby filmu, który ładuje
się dopiero po przewinięciu, ani wskazówki `preconnect`. Nic nie zatrzymałoby
też filmu dodanego w Google Tag Managerze, bo kontener jest poza repozytorium.

Trybunał Sprawiedliwości UE (C-40/17, Fashion ID) uznał, że właściciel strony
może być współadministratorem danych, które osadzony element zbiera i przekazuje
swojemu dostawcy. Źródła są w artykule na Labie (`docs/lab/pl/embeds.md`).

## Decyzja

- Strona nie osadza filmów, map, widżetów, ramek ani czcionek z serwerów innych
  firm. Zastępuje je własny plik, zrzut ekranu albo zwykły link.
- Test przegląda każdą stronę także pod kątem tego, co się jeszcze nie
  załadowało.
- Nagłówek CSP dostaje `frame-src 'none'` i `media-src 'self'`. Przeglądarka
  odrzuci ramkę lub film niezależnie od tego, kto je dodał.
- Wyjątek wymaga nowego ADR, wpisu w `src/data/vendors.ts`, nowej wersji
  polityki, podglądu z własnego serwera i ładowania dopiero po zgodzie.

## Rozważane alternatywy

- **Tryb zwiększonej prywatności YouTube (`youtube-nocookie.com`).** Ogranicza
  cookies, ale nadal łączy się z Google przed odtworzeniem filmu.
- **Podgląd i film po kliknięciu.** Dobre rozwiązanie, gdy film jest potrzebny.
  Tutaj nie jest, więc byłby to kod i kategoria zgody na zapas.
- **Pełne CSP z listą dozwolonych skryptów, obrazów i połączeń.** Zatrzymałoby
  też piksele z Tag Managera. Wymaga utrzymywania listy domen Google
  i Mouseflow oraz podglądu GTM, a pomyłka po cichu psuje pomiar. To osobna
  zmiana, do rozważenia przy server-side GTM (R4).

## Konsekwencje i kompromisy

- Raport Power BI pozostaje galerią zrzutów, bez interakcji.
- Skrypt lub piksel dodany w Tag Managerze nadal może się załadować po zgodzie.
  Dlatego po każdej publikacji kontenera połączenia sprawdza się ręcznie
  (`docs/gtm-setup.md`).
- Dokumentacja Google wymaga `frame-src` dla GA4 tylko z funkcjami reklamowymi,
  które są tu wyłączone. Ich włączenie wymagałoby zmiany tej decyzji.

## Jak to sprawdzamy

- `tests/privacy.spec.ts`: każda strona po rozwinięciu paneli i przewinięciu do
  końca nie ma osadzonych treści i nie łączy się z inną domeną.
- `tests/consent.spec.ts`: to samo po odmowie i po wycofaniu zgody.
- `tests/embeds.spec.ts`: skaner wykrywa siedem przykładów, a przeglądarka
  z nagłówkiem z `public/_headers` odrzuca film, który bez niego się ładuje.
- `tests/security-headers.test.ts`: nagłówek nie zniknie przy późniejszej
  zmianie.
- Na żywej stronie: `SITE_URL=https://datawithnela.com npx playwright test
tests/privacy.spec.ts`, bez wysyłania czegokolwiek do analityki.
