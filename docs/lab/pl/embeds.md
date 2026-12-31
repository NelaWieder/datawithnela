---
title: 'Osadzone treści: kto jeszcze widzi odwiedzających'
summary: 'Film, mapa albo czcionka z cudzego serwera potrafią przekazać dane odwiedzającego innej firmie, zanim ten cokolwiek kliknie. Za to, że do tego doszło, odpowiada też właściciel strony.'
---

# Osadzone treści: kto jeszcze widzi odwiedzających

Baner zgody pilnuje narzędzi, o których pamiętamy. Osadzone treści łatwo przeoczyć, bo wyglądają jak część strony. Punktem wyjścia był [artykuł Matomo](https://matomo.org/blog/2026/12/website-embeds-tracking-responsibility/). Matomo sprzedaje własną analitykę, więc najważniejsze twierdzenia zostały sprawdzone w innych źródłach. Na tej podstawie powstała zasada dla tej strony i testy, które jej pilnują.

## Dlaczego to ważne

- **Wystarczy otworzyć stronę.** Żeby pokazać osadzony element, przeglądarka łączy się z serwerem jego dostawcy i podaje mu co najmniej adres IP. Kliknięcie nie jest potrzebne.
- **Odpowiada też właściciel strony.** W [sprawie Fashion ID](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A62017CJ0040) sklep dodał przycisk „Lubię to”, a dane odwiedzających trafiały do Facebooka. Trybunał Sprawiedliwości UE uznał, że sklep może być współodpowiedzialny za ich zbieranie i przekazywanie, choć sam ich nie widział. Nie odpowiada za to, co Facebook robi z nimi później. O zgodę, jeśli jest potrzebna, musi zapytać właściciel strony, i to przed przekazaniem danych.
- **Brak cookies to nie brak danych.** W [teście z października 2026](https://swarmify.com/blog/what-is-youtube-nocookie/) film w trybie zwiększonej prywatności YouTube nie zapisał cookies. Przed naciśnięciem „play” wysłał jednak 14 żądań do zewnętrznych serwerów i zapisał dane w pamięci przeglądarki. To jeden pomiar, wykonany przez firmę, która sprzedaje hosting filmów.
- **Dotyczy to nawet czcionek.** [Sąd w Monachium](https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2022-N-612) uznał w 2022 roku, że strona bezprawnie przekazała Google adres IP, bo pobierała czcionki z jego serwera.

## Zasada na tej stronie

- **Nic z zewnątrz.** Strona nie osadza filmów, map, widżetów ani czcionek z serwerów innych firm. Jedyne zewnętrzne narzędzia to Google Analytics z Tag Managerem i Mouseflow, każde dopiero po właściwej zgodzie.
- **Zrzuty zamiast raportu na żywo.** Raport Power BI pokazuję jako galerię obrazów z mojego serwera. Kosztem jest brak interakcji: nie da się w nim kliknąć filtra.
- **Link zamiast widżetu.** Do LinkedIn i GitHuba prowadzą zwykłe linki. Druga strona dowiaduje się o odwiedzającym dopiero wtedy, gdy w nie kliknie.
- **Wyjątek wymaga decyzji.** Gdyby osadzenie było kiedyś potrzebne, najpierw powstanie opisana decyzja i wpis w polityce prywatności. Do czasu zgody odwiedzający zobaczy tylko podgląd z mojego serwera.

## Jak tego pilnuję

- **Skan każdej strony.** Przy każdej zmianie test otwiera wszystkie strony, rozwija panele i przewija je do końca. Każde połączenie z inną firmą zatrzymuje publikację.
- **Szukanie tego, co jeszcze się nie załadowało.** Film może czekać, aż ktoś do niego przewinie, więc sama lista połączeń nie wystarczy. Test przegląda też gotową stronę: ramki, skrypty, obrazy, czcionki i zapowiedzi połączeń.
- **Sprawdzenie samego testu.** Dostaje siedem przykładów, między innymi film, mapę i piksel śledzący, i musi wykryć każdy z nich.
- **Odmowa i wycofanie.** Osobny test sprawdza, że po odmowie i po wycofaniu zgody następna strona nie łączy się z nikim poza moją domeną.
- **Blokada w przeglądarce.** Nagłówek bezpieczeństwa (CSP) zabrania ładowania ramek oraz filmów i dźwięku z innych domen. Zadziała także wtedy, gdy ktoś doda film w Tag Managerze, z pominięciem kodu i testów.

## Czego testy nie zobaczą

- **Zmian w Tag Managerze.** Jego zawartość jest poza kodem strony. Blokada zatrzyma ramkę lub film, ale nie skrypt ani piksel. Dlatego po każdej publikacji kontenera trzeba ręcznie sprawdzić połączenia po zgodzie.
- **Przekazywania między serwerami.** Przeglądarka pokazuje tylko to, co sama wysyła. Dalszą drogę danych opisują umowy i dokumentacja dostawców.
- **Oceny prawnej.** Test mówi, dokąd idą dane. Nie mówi, czy wolno je tam wysłać.

## Sprawdź dowolną stronę w dwie minuty

1. **Otwórz okno prywatne.** Bez dodatków blokujących reklamy, bo ukryją to, czego szukasz.
2. **Włącz podgląd sieci, zanim wejdziesz na stronę.** W Chrome lub Edge naciśnij F12, wybierz kartę Network (Sieć) i zaznacz „Preserve log” (Zachowaj dziennik).
3. **Wejdź na stronę i nie klikaj banera.** Przewiń ją do końca i rozwiń, co się da.
4. **Pokaż tylko obce domeny.** W menu „More filters” (Więcej filtrów) zaznacz „3rd-party requests”. Na tej stronie lista jest pusta. Gdzie indziej każda pozycja to inny serwer, który właśnie dostał adres IP. Sprawdź, do kogo należy.
5. **Zajrzyj do pamięci przeglądarki.** Karta Application (Aplikacja): Cookies, Local storage, Session storage i IndexedDB.
6. **Powtórz po odmowie, po zgodzie i po jej wycofaniu.** Za każdym razem odśwież stronę. Po odmowie i po wycofaniu powinno być tak jak na początku, poza zapisem samej decyzji.
