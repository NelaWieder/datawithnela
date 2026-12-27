---
title: 'Jak używałam AI'
summary: 'AI przyspiesza wykonanie. Za kierunek, jakość i zgodność z prawem odpowiadam ja.'
---

# Jak używałam AI

Ten projekt powstał we współpracy z AI, a jej udział jest jawny: każdy commit przygotowany z pomocą Claude’a jest oznaczony w historii repozytorium. Najwięcej o tej współpracy mówią miejsca, w których pierwsza propozycja nie wystarczyła, dlatego od nich zaczynam.

## Gdzie zmieniłam kierunek

- **Nagrania sesji.** Plan zakładał Microsoft Clarity. Po lekturze warunków, które czynią Microsoft niezależnym administratorem z prawem do wykorzystania danych w celach reklamowych, odrzuciłam to narzędzie. Wybrałam Mouseflow, który działa jako podmiot przetwarzający.
- **Dowód zgody.** Pierwsza propozycja była zbyt wąska: nie pozwalała pokazać, co dokładnie widział odwiedzający. Po analizie wytycznych EDPB i CNIL dodałam czas serwera, wersję kodu, sposób podjęcia decyzji i archiwum tekstów banera.
- **Usuwanie korespondencji.** Polityka prywatności obiecywała usuwanie e-maili, zanim istniał mechanizm, który to robi. Wymagałam skryptu z filtrem po adresie odbiorcy i trybem podglądu, a usuwanie włączyłam dopiero po sprawdzeniu, że obejmuje wyłącznie właściwe wiadomości.
- **Motyw strony.** Pierwsza wersja zapamiętywała motyw na stałe, bez pytania. Przyjęłam zasadę, że funkcji nie upraszczam kosztem prywatności: motyw dopasowuje się do urządzenia bez żadnego zapisu, ręczny wybór działa do końca wizyty, a między wizytami jest pamiętany tylko za zgodą.
- **Baner zgody.** Ustaliłam standard treści: jasna, krótka i profesjonalna. Szczegóły techniczne przeniosłam do polityki prywatności, a układ z dwiema zakładkami wybrałam po porównaniu wariantów na komputerze i telefonie.
- **Konfiguracja Google Tag Managera.** AI przygotowała plik do importu kontenera i oceniła podgląd importu jako poprawny. Zaimportowałam go najpierw do osobnego obszaru roboczego i zauważyłam, że ustawienia kontenera nie widzą mojej usługi GA4. Zakwestionowałam konfigurację i miałam rację: plik zastępował usługę docelową GA4 starszym tagiem Google, którego nie obejmują ustawienia kontenera, np. reguła ruchu wewnętrznego. Błąd zatrzymałam przed publikacją, a pełny plik zastąpił mniejszy, który dokłada tylko pomiar szybkości strony.
- **Logo.** Dwie rundy propozycji AI mnie nie przekonały, bo znak miał mocno łączyć się z danymi. Pomysł podałam sama: linia wzrostu na wykresie, która układa się w literę N. AI narysowała warianty, a ja wybrałam ostateczny.

## Model pracy

AI pełni rolę wykonawcy, partnera do burzy mózgów i researchera technologii: pisze kod i testy automatyczne oraz przygotowuje warianty rozwiązań. Ja definiuję cele i zasady, podejmuję decyzje, weryfikuję wyniki i odpowiadam za zgodność z przepisami.

Nie czytam każdej linijki kodu. Sprawdzam to, za co odpowiadam: cel, zakres, zachowanie strony i skutki dla odwiedzającego. To, czego nie ocenię, patrząc na stronę, muszą potwierdzić testy i automatyczna analiza bezpieczeństwa kodu.

## Weryfikacja zamiast zaufania

- Kluczowe tezy prawne i techniczne sprawdzam w źródłach pierwotnych: przepisach, wytycznych EDPB i organów nadzorczych oraz dokumentacji dostawców.
- Konfrontuję odpowiedzi kilku narzędzi AI: jedno wykonuje, drugie pełni rolę recenzenta.
- Testy automatyczne pilnują faktów: przed zgodą nic się nie ładuje, a każdy zapis w urządzeniu jest opisany w polityce prywatności. Ręcznie oceniam to, czego test nie zmierzy: zgodność z wartościami projektu, poszanowanie prywatności, spójność i wysiłek, jakiego strona wymaga od odwiedzającego.

## Droga zmiany: od pomysłu do produkcji

[Raport DORA z 2025 roku](https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report) pokazuje, że zespoły korzystające z AI wdrażają więcej, ale mniej stabilnie, jeśli brakuje im testów i szybkiej informacji zwrotnej. Dlatego każda zmiana, także ta przygotowana przez AI, przechodzi przez ten sam proces. To standard zespołów IT, dobrany do skali jednoosobowego projektu.

1. **Cel i decyzja.** Zaczynam od tego, co ma się zmienić i po co. Większe decyzje spisuję jako ADR, zanim powstanie kod.
2. **Osobna gałąź i pull request.** AI przygotowuje zmianę na osobnej gałęzi i opisuje ją w pull requeście: co, dlaczego, jak przetestowano, co sprawdzić. Jedna gałąź to jedna sprawa, bo małą zmianę łatwiej sprawdzić i cofnąć.
3. **Automatyczne bramki.** Przy każdym pull requeście uruchamiają się testy: budowanie strony, dostępność (WCAG 2.2 AA), strażnicy prywatności (przed zgodą zero zapisów w urządzeniu i zero zapytań do obcych domen), długość PDF i budżet wydajności. Czerwony wynik blokuje scalenie. Reguła, która nie może mieć wyjątków, jest testem, a nie prośbą do AI.
4. **Podgląd.** Każdy pull request dostaje tymczasową kopię strony z osobną bazą testową i bez narzędzi analitycznych. Sprawdzam ją na telefonie i komputerze, w obu motywach i obu językach.
5. **Przegląd i scalenie.** Sprawdzam, czy opis odpowiada celowi, a zakres zmienionych plików opisowi. O każdą zmianę w plikach dotyczących prywatności, bazy danych i wdrożeń dopytuję. Scalam ja, nigdy AI.
6. **Wdrożenie.** Po scaleniu testy uruchamiają się ponownie, a na produkcję trafiają dokładnie te pliki, które je przeszły. Test po wdrożeniu sprawdza, czy strona odpowiada, a powrót do poprzedniej wersji jest opisany krok po kroku.

## Czego świadomie nie wdrożyłam

- **Zatwierdzenia przez drugą osobę.** W jednoosobowym projekcie byłoby fikcją. Jego rolę pełnią testy, podgląd i mój przegląd. Włączę je, gdy do projektu dołączy druga osoba.
- **Stałego środowiska testowego.** Osobny podgląd dla każdej zmiany jest prostszy w utrzymaniu i nie rozjeżdża się z produkcją.
- **Stopniowego wypuszczania zmian.** Przy tym ruchu 5% odwiedzin to jedna, dwie osoby, więc nie dałoby to żadnego sygnału. Stawiam na testy przed wdrożeniem i szybki powrót do poprzedniej wersji.
- **Formalnego pomiaru wskaźników DORA.** Przy kilku wdrożeniach w tygodniu liczby nic by nie znaczyły, z tego samego powodu, dla którego nie robię tu testów A/B.

## Zasady

- AI nie podejmuje decyzji, zwłaszcza w sprawach prywatności i prawa.
- Nie wdrażam rozwiązania, którego działania i skutków nie potrafię wyjaśnić. Dotyczy to każdego kroku konfiguracji, od zakupu domeny po bazę danych i wdrożenia.
- AI nie akceptuje w moim imieniu warunków usług i ma dostęp wyłącznie do zasobów potrzebnych w danym zadaniu.

## Wnioski

AI bardzo skraca drogę od pomysłu do prototypu. Wersja dopracowana, stabilna i pewna nadal wymaga osądu, weryfikacji i konsekwencji, i właśnie tam koncentruję swoją pracę. AI chętnie idzie na skróty, więc pytam o ograniczenia i alternatywy, zanim przyjmę odpowiedź.

Przyspieszenie zmienia też charakter pracy: jedna osoba prowadzi równolegle wiele wątków, a decyzje, których AI nie powinno podejmować, pojawiają się znacznie częściej. Dlatego świadomie ustalam priorytety i nie deleguję odpowiedzialności.

**Wiem, co AI jest w stanie zrobić i jak wykorzystać je odpowiedzialnie, żeby osiągać lepsze efekty.**
