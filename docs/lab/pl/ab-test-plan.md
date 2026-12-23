---
title: 'Plan testu A/B: ile ruchu potrzeba, żeby wynik coś znaczył'
summary: 'Zanim ruszy test, trzeba wiedzieć, jaką decyzję podejmie i czy ruch wystarczy, żeby na nią odpowiedzieć. Tu widać to na liczbach z 32 487 prawdziwych testów.'
---

# Plan testu A/B: ile ruchu potrzeba, żeby wynik coś znaczył

To ćwiczenie na publicznych danych. **Testu nie przeprowadzono**, a pomysł na zmianę jest hipotetyczny. Dane wyszukała, a obliczenia i szkic tekstu przygotowała AI (Claude). Liczby pochodzą z [archiwum testów serwisu Upworthy](https://doi.org/10.1038/s41597-021-00934-7) (licencja CC BY 4.0): portal testował nagłówki i zdjęcia artykułów od stycznia 2013 do kwietnia 2015 roku.

## Pytanie i decyzja

**Sytuacja.** Portal z artykułami pokazuje pod tekstem polecany artykuł: zdjęcie i nagłówek. Klika w niego 1,52% osób, które go dostały (8 182 674 kliknięcia na 538 272 878 przydziałów do testów).

**Pomysł.** Dodać przy nagłówku czas czytania, na przykład „4 min”.

**Hipoteza.** Część osób nie klika, bo nie wie, ile czasu zajmie artykuł. Jeśli zobaczą to od razu, więcej z nich go otworzy, a ci, którzy otworzą, nie będą częściej rezygnować w połowie.

**Decyzja, której służy test.** Czy pokazywać czas czytania przy wszystkich polecanych artykułach? Jeśli żaden wynik nie zmieniłby tej decyzji, testu nie warto robić.

## Co mierzyć

- **Główna miara: odsetek osób, które otworzyły polecany artykuł.** Jedna miara, wybrana przed startem. Przy dziesięciu niezależnych miarach ryzyko choć jednej fałszywej wygranej rośnie z 5% do 40%.
- **Miara ochronna: odsetek otwierających, którzy doczytali do końca.** Kliknięcie to jeszcze nie wartość dla czytelnika. Jeśli kliknięć przybędzie, a doczytań wyraźnie ubędzie, zmiana tylko lepiej łowi uwagę. To sygnał ostrzegawczy, nie dowód: czas czytania może przyciągnąć innych czytelników niż dotąd.
- **Czego brakuje.** Archiwum nie zawiera danych o doczytaniach. Przed testem trzeba więc przez tydzień lub dwa mierzyć je na obecnej wersji, żeby znać punkt wyjścia.

## Ile osób i jak długo

Im mniejszą różnicę chcemy zauważyć, tym więcej osób potrzeba. Dlatego najpierw pada pytanie biznesowe: **jakiej poprawy nie chcemy przegapić?** Tu założenie to 5%, czyli wzrost z 1,52% do 1,60%.

| Najmniejsza poprawa do wykrycia | Osób w każdej grupie | Osób razem | Część ruchu przez 14 dni |
| :------------------------------ | :------------------- | :--------- | :----------------------- |
| 2,3%                            | 1 944 126            | 3 888 252  | 42,7%                    |
| **5% (wybrana)**                | 416 778              | 833 556    | 9,1%                     |
| 10%                             | 106 692              | 213 384    | 2,3%                     |
| 20%                             | 27 919               | 55 838     | 0,6%                     |

- **Skąd 2,3%?** O tyle według [badania na tych samych danych](https://doi.org/10.1038/s41562-023-01538-4) zmieniało klikalność jedno negatywne słowo w nagłówku. To przypomina, że prawdziwe efekty bywają małe.
- **Ryzyko pomyłki.** Obliczenia przyjmują 5% ryzyka ogłoszenia różnicy, której nie ma, i 80% szans na wykrycie poprawy, jeśli naprawdę wynosi tyle, ile założono.
- **Dlaczego 14 dni, skoro ruchu starczyłoby na krócej?** Przy średnio 650 874 przydziałach dziennie cały ruch zebrałby próbę w niecałe półtora dnia. Taki test pokazałby jednak tylko zachowanie z tych dni. Dwa pełne tygodnie na małej części ruchu obejmują każdy dzień tygodnia dwa razy, a jeśli zmiana zaszkodzi, zobaczy ją mniej osób.

## Jak przeprowadzić test

1. **Losowanie 50/50, jedna osoba zawsze widzi tę samą wersję.** Inaczej ten sam czytelnik trafia do obu grup i różnica się rozmywa.
2. **Prywatność przed startem.** Zapamiętanie wersji to zapis w przeglądarce, więc plan zakłada, że w teście biorą udział tylko osoby, które wyraziły zgodę. Jeśli zgadza się połowa, potrzebna część ruchu rośnie dwukrotnie, a wynik mówi o osobach ze zgodą, nie o wszystkich.
3. **Test bez zmiany (A/A).** Najpierw obie grupy widzą to samo. Jeśli narzędzie pokazuje różnicę, błąd jest w pomiarze.
4. **Kontrola podziału.** Przy 833 556 osobach żadna grupa nie powinna przekroczyć 50,18%. Większa przewaga prawie nigdy nie jest przypadkiem: wyniku się nie czyta, tylko szuka błędu.
5. **Wynik dopiero na końcu.** W trakcie sprawdza się tylko awarie i podział ruchu. Zatrzymanie testu w chwili, gdy wynik akurat wygląda dobrze, zwiększa liczbę fałszywych wygranych.

## Co zrobimy z wynikiem

Zasady zapisane przed startem chronią przed dopasowaniem wniosku do oczekiwań.

| Wynik                                                                      | Decyzja                                                                          |
| :------------------------------------------------------------------------- | :------------------------------------------------------------------------------- |
| Podział ruchu się nie zgadza                                               | Nie czytamy wyniku. Naprawiamy błąd i powtarzamy test                            |
| Wyraźnie więcej otwarć, a spadek doczytań o ponad 3 punkty można wykluczyć | Wdrażamy                                                                         |
| Wyraźnie więcej otwarć, ale takiego spadku doczytań nie da się wykluczyć   | Nie wdrażamy. Sprawdzamy, czego czytelnicy się spodziewali, a czego nie znaleźli |
| Brak wyraźnej różnicy                                                      | Nie wdrażamy. Wniosek brzmi „nie wykryliśmy poprawy”, a nie „zmiana nie działa”  |
| Wyraźnie mniej otwarć                                                      | Nie wdrażamy i zapisujemy, że hipoteza się nie potwierdziła                      |

„Wyraźnie” znaczy, że cały 95-procentowy przedział ufności leży po jednej stronie zera. Granica 3 punktów procentowych to też decyzja podjęta z góry, ale musi pasować do ruchu: artykuł otworzy około 6 300 osób w każdej grupie, a tyle wystarczy, żeby taki spadek wykluczyć, jeśli naprawdę go nie ma.

## Czego uczą prawdziwe testy

- **Za mała próba.** Średnio jedna wersja w archiwum miała 3 569 przydziałów. Przy takiej liczbie da się pewnie wykryć dopiero poprawę o około 61%. Autorzy archiwum piszą, że redakcja nie liczyła wcześniej potrzebnej próby, a testy kończyła według własnej oceny.
- **Za dużo wersji naraz.** Test miał średnio prawie 5 wersji. Gdy cztery z nich porównuje się z piątą, ryzyko choć jednej fałszywej wygranej rośnie z 5% do nawet 19%.
- **Zepsute losowanie.** W 7 004 testach (22%) podział prawdopodobnie nie był losowy, najpewniej przez pamięć podręczną serwera. Autorzy opisali to w [korekcie z 2024 roku](https://doi.org/10.1038/s41597-024-03600-w), trzy lata po publikacji danych. Dlatego kontrola podziału jest w tym planie obowiązkowa.

## Ograniczenia tego planu

- **Punkt wyjścia jest uśredniony.** 1,52% to średnia z całego archiwum, razem z testami o wątpliwym losowaniu. Prawdziwy plan zaczyna się od danych własnego serwisu z ostatnich tygodni.
- **Przydział to nie osoba.** Archiwum liczy sesje przeglądarki, a ta sama osoba mogła wrócić. W ciągu 14 dni różnych osób będzie mniej niż sesji, więc potrzebna część ruchu okaże się większa.
- **Dane mają ponad 10 lat** i pochodzą z jednego portalu. Uczą metody, nie mówią, ile kliknięć zbierze dziś inny serwis.
- **Na tej stronie taki test nie ma sensu.** Do wykrycia poprawy o 5% potrzeba ponad 800 tysięcy osób. Przy małym ruchu więcej powie kilka rozmów z czytelnikami.

Obliczenia są w repozytorium: [założenia](https://github.com/NelaWieder/datawithnela/blob/main/src/data/ab-test-plan.ts), [wzory](https://github.com/NelaWieder/datawithnela/blob/main/src/lib/ab-test.ts) i [test](https://github.com/NelaWieder/datawithnela/blob/main/tests/ab-test-plan.test.ts), który pilnuje, żeby liczby w tekście się z nimi zgadzały.
