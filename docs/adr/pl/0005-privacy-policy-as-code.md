---
id: '0005'
title: 'Polityka prywatności generowana z danych i pilnowana w CI'
summary: 'Polityka prywatności nie jest pisana ręcznie w szablonie, tylko powstaje z tych samych plików, które opisują narzędzia na stronie. Nowe narzędzie nie przejdzie testów, dopóki nie zostanie opisane, a każda zmiana treści dostaje nowy numer wersji.'
status: accepted
date: 2026-12-18
featured: true
---

# ADR-0005: Polityka prywatności generowana z danych i pilnowana w CI

## Kontekst

Polityka prywatności musi zawierać konkretne informacje: cele i podstawy
prawne przetwarzania, okres przechowywania, odbiorców danych, przekazywanie
poza EOG, prawa osoby, której dane dotyczą (art. 13 i 14 RODO), a także opis
każdego zapisu w urządzeniu (art. 399 Prawa komunikacji elektronicznej, art. 5
ust. 3 dyrektywy ePrivacy). Ma być przy tym zwięzła i napisana prostym
językiem (art. 12 RODO).

W praktyce polityka najczęściej rozjeżdża się z rzeczywistością: ktoś dodaje
tag w GTM albo nowe narzędzie, a tekst polityki zostaje bez zmian. Na tej
stronie narzędzia będą dochodzić co release (GA4, Clarity, sGTM, własna
analityka), więc ryzyko jest realne.

## Decyzja

- Wszystko, co opisuje przetwarzanie, żyje w typowanych plikach danych:
  `src/data/processing.ts` (cele, dane, podstawy, retencja, źródło danych),
  `src/data/vendors.ts` (odbiorcy, ich rola, transfery, domeny, zapisy w
  urządzeniu) i `src/data/consent-config.ts` (wersje i historia zmian). Strona
  polityki tylko je renderuje.
- Tekst ogólny (prawa, skarga, kontakt) jest w `src/content/privacy.yaml`.
  Zdania zależne od tego, czy strona prosi o zgodę, mają znacznik `onlyIf`,
  więc zdanie „strona nie pokazuje banera cookies” zniknie samo, gdy pojawi się
  pierwsze przetwarzanie na podstawie zgody.
- Wersja polityki ma postać GŁÓWNA.POMOCNICZA. Do każdej wersji zapisany jest
  odcisk (hash) treści i osobny odcisk struktury, czyli tego, co, przez kogo i
  na jakiej podstawie jest przetwarzane. Zmiana struktury wymaga nowej wersji
  głównej, a od Release 2 także ponownego pytania o zgodę.
- Odbiorców opisuję zgodnie z ich faktyczną rolą: podmiot przetwarzający na
  podstawie umowy powierzenia albo osobny administrator. Prywatna skrzynka
  Gmail nie jest objęta umową powierzenia, więc Google jest opisany jako
  osobny administrator, a nie jako firma, której „powierzam” dane.

## Rozważane alternatywy

- **Generator polityki lub gotowy CMP ze skanerem cookies.** Szybki start, ale
  skaner widzi tylko cookies w przeglądarce, a nie cele, podstawy prawne czy
  przekazywanie poczty. Tekst byłby ogólny i nie mówiłby, co naprawdę robi ta
  strona.
- **Polityka jako zwykły tekst w Markdown.** Najprościej się ją pisze i czyta,
  ale nic nie pilnuje, żeby nadążała za kodem.
- **Pełny rejestr czynności przetwarzania (art. 30 RODO).** Osoba fizyczna
  prowadząca stronę o tej skali nie musi go prowadzić. Plik `processing.ts`
  jest jego uproszczoną, publiczną wersją, wystarczającą do polityki.

## Konsekwencje i kompromisy

- Dodanie narzędzia wymaga kilku kroków w danych i nowej wersji polityki.
  Lista kroków jest w `docs/privacy-policy.md`, a skrypt
  `npm run policy:fingerprint` podpowiada, jakiej wersji potrzeba.
- Każda poprawka treści, nawet literówka, wymaga nowej wersji pomocniczej. To
  świadomy wybór: historia zmian jest pełna i publiczna.
- Testy nie sprawdzą, czy opis jest prawdziwy prawnie, np. czy dostawca nadal
  ma certyfikat Data Privacy Framework. To pozostaje przeglądem przed każdym
  release'em.

## Jak to sprawdzamy

- `tests/policy.test.ts`: każdy odbiorca ma udokumentowany cel, przetwarzanie
  na podstawie zgody ma kategorię zgody, zapis spoza kategorii Niezbędne ma
  cel oparty na zgodzie, a odcisk aktualnej wersji zgadza się z treścią.
  Zmiana struktury bez nowej wersji głównej daje czerwony wynik.
- `tests/privacy.spec.ts`: każdy zapis w przeglądarce i każda domena, z którą
  łączy się przeglądarka, musi być opisana w `vendors.ts`.
- Test negatywny: zmiana treści w `privacy.yaml` bez nowej wersji daje
  czerwony wynik z gotowym odciskiem do wpisania.
