---
title: 'Jak używałam AI'
summary: 'AI przyspiesza wykonanie. Za kierunek, jakość i zgodność z prawem odpowiadam ja.'
---

# Jak używałam AI

Ten projekt powstał we współpracy z AI, a jej udział jest jawny: każdy commit przygotowany z pomocą Claude’a jest oznaczony w historii repozytorium. Najwięcej o tej współpracy mówią miejsca, w których pierwsza propozycja nie wystarczyła, dlatego od nich zaczynam.

## Gdzie zmieniłam kierunek

- **Nagrania sesji.** Plan zakładał Microsoft Clarity. Jego warunki czynią Microsoft niezależnym administratorem, który może wykorzystać dane w celach reklamowych, więc odrzuciłam to narzędzie. Wybrałam Mouseflow, który działa jako podmiot przetwarzający.
- **Dowód zgody.** Pierwsza propozycja nie pozwalała pokazać, co dokładnie widział odwiedzający. Po analizie wytycznych EDPB i CNIL dodałam czas serwera, wersję kodu, sposób podjęcia decyzji i archiwum tekstów banera.
- **Usuwanie korespondencji.** Polityka prywatności obiecywała usuwanie e-maili, zanim istniał mechanizm, który to robi. Wymagałam skryptu z filtrem po adresie odbiorcy i trybem podglądu, a włączyłam go dopiero po sprawdzeniu, że obejmuje wyłącznie właściwe wiadomości.
- **Motyw strony.** Pierwsza wersja zapamiętywała motyw na stałe, bez pytania. Teraz ręczny wybór działa do końca wizyty, a między wizytami jest pamiętany tylko za zgodą.
- **Konfiguracja Google Tag Managera.** AI oceniła przygotowany przez siebie plik do importu jako poprawny. Zaimportowałam go najpierw do osobnego obszaru roboczego i zauważyłam, że ustawienia kontenera nie widzą mojej usługi GA4. Plik zastępował ją starszym tagiem Google, którego nie obejmowała np. reguła ruchu wewnętrznego. Błąd zatrzymałam przed publikacją.
- **Logo.** Dwie rundy propozycji AI mnie nie przekonały, bo znak miał mocno łączyć się z danymi. Pomysł podałam sama: linia wzrostu na wykresie, która układa się w literę N. AI narysowała warianty, a ja wybrałam ostateczny.

## Kto za co odpowiada

AI pisze kod i testy, szuka technologii i przygotowuje warianty rozwiązań. Ja wyznaczam cele i zasady, podejmuję decyzje i odpowiadam za zgodność z przepisami.

- **Czego nie robię.** Nie czytam każdej linijki kodu. Sprawdzam cel, zakres, zachowanie strony i skutki dla odwiedzającego. To, czego nie ocenię, patrząc na stronę, muszą potwierdzić testy i automatyczna analiza bezpieczeństwa kodu.
- **Granica.** Nie wdrażam rozwiązania, którego działania i skutków nie potrafię wyjaśnić.
- **Źródła.** Kluczowe tezy prawne i techniczne sprawdzam w przepisach, wytycznych organów nadzorczych i dokumentacji dostawców. Odpowiedź jednego narzędzia AI recenzuje drugie.
- **Dostęp.** AI nie akceptuje w moim imieniu warunków usług i korzysta wyłącznie z zasobów potrzebnych w danym zadaniu.

## Droga zmiany: od pomysłu do produkcji

[Raport DORA z 2025 roku](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report) pokazuje, że zespoły korzystające z AI wdrażają więcej, ale mniej stabilnie, jeśli brakuje im testów i szybkiej informacji zwrotnej. Dlatego każda zmiana przechodzi przez ten sam proces.

1. **Cel i decyzja.** Zaczynam od tego, co ma się zmienić i po co. Większe decyzje spisuję jako ADR, zanim powstanie kod.
2. **Osobna gałąź i pull request.** AI przygotowuje zmianę osobno i opisuje: co, dlaczego, jak przetestowano, co sprawdzić. Jedna gałąź to jedna sprawa, bo małą zmianę łatwiej sprawdzić i cofnąć.
3. **Automatyczne bramki.** Testy sprawdzają budowanie strony, dostępność, prywatność, długość PDF i szybkość. Czerwony wynik blokuje scalenie. Reguła, która nie może mieć wyjątków, jest testem, a nie prośbą do AI.
4. **Podgląd.** Każda zmiana dostaje tymczasową kopię strony z osobną bazą testową i bez narzędzi analitycznych. Sprawdzam ją na telefonie i komputerze, w obu motywach i obu językach.
5. **Przegląd i scalenie.** Sprawdzam, czy zakres zmienionych plików odpowiada opisowi, i dopytuję o każdą zmianę dotyczącą prywatności, bazy danych i wdrożeń. Scalam ja, nigdy AI.
6. **Wdrożenie.** Na produkcję trafiają dokładnie te pliki, które przeszły testy. Test po wdrożeniu sprawdza, czy strona odpowiada, a powrót do poprzedniej wersji jest opisany krok po kroku.

## Czego świadomie nie wdrożyłam

- **Zatwierdzenia przez drugą osobę.** W jednoosobowym projekcie byłoby fikcją. Włączę je, gdy dołączy druga osoba.
- **Stałego środowiska testowego.** Osobny podgląd dla każdej zmiany jest prostszy w utrzymaniu i nie rozjeżdża się z produkcją.
- **Stopniowego wypuszczania zmian.** Przy tym ruchu 5% odwiedzin to jedna, dwie osoby, więc nie dałoby to żadnego sygnału.
- **Formalnego pomiaru wskaźników DORA.** Przy kilku wdrożeniach w tygodniu liczby nic by nie znaczyły, z tego samego powodu, dla którego nie robię tu testów A/B.

## Wnioski

AI bardzo skraca drogę od pomysłu do prototypu. Wersja dopracowana, stabilna i pewna nadal wymaga osądu, weryfikacji i konsekwencji. AI chętnie idzie na skróty, więc pytam o ograniczenia i alternatywy, zanim przyjmę odpowiedź.

Zmienia się też charakter pracy: jedna osoba prowadzi równolegle wiele wątków, a decyzje, których AI nie powinno podejmować, pojawiają się znacznie częściej. Dlatego świadomie ustalam priorytety i nie deleguję odpowiedzialności.

**Wiem, co AI jest w stanie zrobić i jak wykorzystać je odpowiedzialnie, żeby osiągać lepsze efekty.**
