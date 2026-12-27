---
id: '0015'
title: 'CV do pobrania jako osobny dokument'
summary: 'CV do pobrania nie jest już wydrukiem strony. To osobny, dwustronicowy układ zbudowany z tych samych faktów, który można dopasować do oferty pracy bez przepisywania i bez dopowiadania.'
status: accepted
date: 2026-12-27
featured: false
---

# ADR-0015: CV do pobrania jako osobny dokument

## Kontekst

Dotąd PDF był stroną internetową ze stylami druku. Treść była w jednym miejscu, ale
wynik wyglądał jak wydruk: jedna trzecia drugiej strony była pusta, większość
stanowisk nie miała szczegółów, brakowało dziewięciu certyfikatów, a tekst był rysowany
fontami Type 3, które w części czytników PDF wyglądają niestarannie. Chromium tworzy
je z fontów zmiennych, których używa strona.

Stronę i CV czyta się też inaczej. Odwiedzający rozwija to, co go interesuje.
Rekruter przegląda dwie strony, najczęściej zaczynając od doświadczenia, a system
rekrutacyjny czyta plik jako zwykły tekst. CV ma też być bazą dla wersji pisanych pod
konkretne oferty.

## Decyzja

- **Osobny układ, te same fakty.** `src/cv/document.astro` składa dokument A4 z plików
  w `src/content/`. Fakty nigdy nie są kopiowane.
- **Wersja to lista wyborów.** `src/content/cv/base.yaml` zawiera nagłówek,
  podsumowanie i identyfikatory faktów do wydrukowania, w kolejności. Identyfikator,
  który nie istnieje, zatrzymuje budowanie.
- **Wersje pod oferty są prywatne.** Leżą w `cv-private/`, które Git ignoruje:
  repozytorium jest publiczne i nie może pokazywać, gdzie Nela aplikuje. Tylko taka
  wersja może zawierać numer telefonu.
- **Dokument nigdy nie jest stroną internetową.** Powstaje z osobną konfiguracją w
  folderze tymczasowym, jest drukowany i usuwany.
- **Dwie strony, jedna kolumna, prawdziwy tekst, typowe nagłówki, statyczne fonty.**
  Workday, Greenhouse i Bullhorn wymieniają kolumny, tabele, nagłówki strony i obrazy
  jako przyczyny błędnego odczytu CV.
- **Najpierw kluczowe kwalifikacje**, w krótkich punktach pod podsumowaniem. Funkcje AI
  w systemach rekrutacyjnych porównują CV z ofertą wymaganie po wymaganiu, a ludzie
  przeglądają górę pierwszej strony.
- **Żadnych obrazów, więc bez zdjęcia i logo.** eRecruiter, popularny polski system,
  podaje w dokumentacji, że jego asystent AI nie przeanalizuje pliku CV ze zdjęciem ani
  grafiką. Wersja pod ofertę, która prosi o zdjęcie, nadal może je włączyć.
- **Wybór zamiast kompletu.** Od dwóch do pięciu punktów na rolę, sześć certyfikatów i tekst
  co najmniej 10 pt. Pierwsza wersja miała wszystko, czcionkę 9,5 pt i była zbyt gęsta, żeby
  ją przejrzeć. Pełne opisy i lista szkoleń zostają na stronie, a krótsze wersje tych samych
  faktów leżą w plikach obok pełnych.
- **Bez klauzuli zgody w pliku publicznym.** UODO nazywa zwyczaj jej dopisywania
  niewłaściwym. Część polskich rekruterów wciąż jej oczekuje, więc wersja pod ofertę
  może ją zawierać.

## Rozważane alternatywy

- **Lepsze style druku na stronie.** Bez drugiego układu do utrzymania, ale każdy
  element potrzebuje wariantu na ekran i do druku, a wersja pod ofertę oznaczałaby
  zmianę publicznej strony.
- **Word albo Canva.** Łatwa ręczna edycja, ale druga kopia faktów, która się
  dezaktualizuje. Tak umarły dwie wcześniejsze strony-CV.
- **Biblioteka do PDF.** Pełna kontrola, ale skład tekstu i znaczniki dostępności
  trzeba by pisać ręcznie. Chromium robi jedno i drugie.
- **Trzy strony.** Miejsce na wszystko, ale brytyjskie poradnictwo zawodowe zaleca
  najwyżej dwie, a na trzeciej byłyby treści najmniej istotne.

## Konsekwencje i kompromisy

- Nowa sekcja na stronie nie trafi do PDF sama; ktoś decyduje, czy tam pasuje.
- Wydruk strony z przeglądarki nadal działa i wygląda inaczej niż PDF.
- `npm run pdf` buduje stronę drugi raz, co trwa kilka sekund.
- Prywatnych wersji nie chroni kopia w Gicie, trzeba je przechowywać gdzie indziej.
- Wersja bazowa wypełnia obie strony, więc nowy wpis oznacza usunięcie lub skrócenie
  innego.

## Jak to sprawdzamy

- `npm run pdf` jest w CI czerwone, gdy PDF ma więcej niż dwie strony albo font Type 3.
- `tests/cv-documents.test.ts` sprawdza, że nieznane identyfikatory są odrzucane, cytat
  jest dosłowny, wersja publiczna nie ma numeru telefonu ani zdjęcia, a Git ignoruje `cv-private/`.
