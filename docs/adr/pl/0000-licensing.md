---
id: '0000'
title: 'Osobne licencje dla kodu i treści osobistych'
summary: 'Każdy może wykorzystać kod tej strony, ale nikt nie może wykorzystać mojego CV, zdjęć ani tekstów jako własnych.'
status: accepted
date: 2026-12-13
featured: false
---

# ADR-0000: Osobne licencje dla kodu i treści osobistych

## Kontekst

Repozytorium jest publiczne, bo kod, testy i historia commitów są częścią
portfolio. Zawiera dwa bardzo różne rodzaje materiałów:

1. **Kod źródłowy** (komponenty, logika zgód, testy, skrypty budowania). Jego
   wartość dla czytelnika polega na tym, że można go przejrzeć i wykorzystać.
2. **Treści osobiste** (teksty CV, zdjęcia, baner, zrzuty raportów,
   generowane PDF-y, ADR-y i artykuły z Labu). Opisują realną osobę, a ich
   skopiowanie pozwoliłoby się pod nią podszyć albo przypisać sobie jej pracę.

Publiczne repozytorium bez licencji jest z mocy prawa „wszelkie prawa
zastrzeżone”, co blokuje sensowne ponowne użycie kodu. Jedna liberalna
licencja na wszystko pozwoliłaby z kolei każdemu opublikować CV i zdjęcia.

## Decyzja

- Kod jest udostępniony na **licencji MIT** (`LICENSE`).
- Treści osobiste: **© Nela Wieder, wszelkie prawa zastrzeżone**. Krótkie
  cytaty z podaniem źródła są dozwolone.
- Zakres jest opisany w trzech miejscach, które czytelnik sprawdzi: w pliku
  `LICENSE`, w sekcji „Licensing” w `README.md` i w tym ADR.

## Rozważane alternatywy

- **Brak licencji.** Najprostsze, ale kod staje się prawnie nieużywalny, a w
  repozytorium-wizytówce wygląda to na przeoczenie.
- **MIT na wszystko.** Wprost pozwalałoby na ponowne użycie zdjęcia i CV.
- **Creative Commons (CC BY 4.0 lub CC BY-NC-ND 4.0) dla treści.** Rozsądne
  dla artykułów, ale nawet najbardziej restrykcyjny wariant pozwala na
  dosłowne rozpowszechnianie CV i portretu. Można do tego wrócić wyłącznie dla
  przyszłych artykułów.
- **Prywatne repozytorium.** Całkowicie usuwa ryzyko, ale też dowód, jak
  strona powstała.

## Konsekwencje i kompromisy

- GitHub wykrywa i wyświetla „MIT” dla całego repozytorium, więc wyjątek dla
  treści musi być dobrze widoczny w README.
- Mieszane licencjonowanie wymaga dyscypliny w układzie plików: treści
  osobiste trafiają wyłącznie do wydzielonych folderów treści i zasobów.
- „Wszelkie prawa zastrzeżone” technicznie nie blokuje kopiowania z publicznej
  strony; jasno określa jednak stanowisko autorki i umożliwia jego
  egzekwowanie.

## Jak to sprawdzamy

- Przegląd repozytorium przed każdym release'em sprawdza, czy nowe treści
  osobiste trafiły wyłącznie do folderów treści i zasobów.
- Plik `LICENSE` i sekcja w README są częścią pierwszego pull requesta i są
  przeglądane razem z tym ADR.
