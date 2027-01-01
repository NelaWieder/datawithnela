---
title: 'Trzy źródła danych, bo żadne nie widzi wszystkiego'
summary: 'Google Analytics nie wie o osobach, które odmówiły, a część przeglądarek go blokuje. Dlatego te same wizyty liczę drugi raz u siebie, a zgody w osobnej bazie.'
---

# Trzy źródła danych, bo żadne nie widzi wszystkiego

## Na co odpowie każde źródło

| Pytanie                                  | Google Analytics 4 | Własne liczniki | Baza decyzji |
| :--------------------------------------- | :----------------- | :-------------- | :----------- |
| Które części CV ludzie otwierają?        | **tak**            | **tak**         | nie          |
| Co działo się w trakcie jednej wizyty?   | **tak**            | nie             | nie          |
| Jak szybko strona działa u ludzi?        | **tak**            | nie             | nie          |
| Ile wizyt liczy się mimo blokady Google? | nie                | **tak**         | nie          |
| Ile osób odmówiło?                       | nie                | nie             | **tak**      |

GA4 i własne liczniki działają tylko po zgodzie na statystyki. Baza decyzji zapisuje każdy wybór w banerze, ale nie wie, co ktoś potem robił na stronie.

## Najpierw pytanie, potem zdarzenie

Na tak małej stronie łatwo mierzyć wszystko, co się da, i nie skorzystać z niczego. Zrobiłam odwrotnie: zdarzenie trafia do planu dopiero wtedy, gdy wiem, jaką decyzję pomoże podjąć. Zostały cztery:

- **`select_content`**: które części CV warto rozwinąć, a które mogą zostać krótkie.
- **`contact_email_copy`**: czy ktoś chce się skontaktować. GA4 samo mierzy kliknięcie w adres, ale skopiowania już nie.
- **`ui_preference_change`**: czy ciemny motyw i wersja angielska są używane na tyle, żeby je rozwijać.
- **`web_vitals`**: czy strona jest szybka na prawdziwych urządzeniach.

Przewijania, pobrań i kliknięć w linki zewnętrzne nie dodawałam, bo GA4 zbiera je samo i liczyłyby się dwa razy. Zmiana zgody też nie jest zdarzeniem w raporcie. GA4 nie widzi odmów, więc pokazałoby odsetek zgód, który wygląda świetnie i jest nieprawdziwy.

Planu pilnuje kod. Zdarzenie spoza listy albo z innym parametrem nie przejdzie testów, więc raport nie rozjedzie się z dokumentacją.

> **Ile mnie to kosztuje.** Na pytanie, którego nie ma w planie, nie odpowiem wstecz. Muszę dodać zdarzenie i zacząć zbierać od zera.

## Ile gubi Google Analytics? Liczę drugi raz, żeby to sprawdzić

Część przeglądarek i rozszerzeń blokuje Google Analytics także u osób, które się zgodziły. Z samego GA4 nie dowiem się, ile wizyt przez to znika. Dlatego po tej samej zgodzie strona wysyła te same zdarzenia także na mój serwer, a ten dodaje jeden do dziennego licznika. Tak wygląda przykładowy, wymyślony wiersz:

| Pole     | Wartość                         | Co z tego wiem                         |
| :------- | :------------------------------ | :------------------------------------- |
| `day`    | `2027-01-01`                    | dzień, bez godziny                     |
| `event`  | `select_content`                | co się wydarzyło                       |
| `path`   | `/pl/`                          | na której podstronie                   |
| `detail` | `content_type=project_details…` | jaki rodzaj treści, z zamkniętej listy |
| `hits`   | `7`                             | ile razy tego dnia                     |

To cały zapis. Nie ma w nim identyfikatora osoby ani sesji, więc nie da się z niego odtworzyć niczyjej wizyty. Gdy licznik pokaże 7, a GA4 za ten sam dzień 5, zobaczę, ile Google nie policzył.

> **Ile mnie to kosztuje.** Widzę rozmiar różnicy, ale nie jej przyczynę w pojedynczej wizycie. Rozszerzenie, które zablokuje także mój adres, obniży obie liczby. Porównania jeszcze nie ma: strona działa od niedawna i danych jest za mało.

## Zmieniłam kolejność prac, bo danych wstecz nie da się odzyskać

Gotowe raporty GA4 pokazują sumy. Żeby zapytać o pojedyncze zdarzenia, potrzebuję ich kopii w BigQuery, czyli bazie, którą odpytuje się w SQL. Według planu eksport miał ruszyć później, po przeniesieniu pomiaru na własny serwer (server-side GTM).

Google kopiuje jednak tylko zdarzenia zebrane po włączeniu eksportu. Każdy tydzień czekania to tydzień danych, których nie będzie. Przestawiłam więc kolejność i włączyłam eksport 27 grudnia 2026.

Najpierw opisałam go w banerze i polityce prywatności, bo w BigQuery widzę pojedyncze zdarzenia z losowym identyfikatorem, a nie tylko sumy. Połączyłam to z innym nowym celem, pomiarem szybkości, dzięki czemu strona zapytała o zgodę ponownie raz, a nie dwa razy.

> **Ile mnie to kosztuje.** Korzystam z darmowego trybu bez karty płatniczej, więc nic nie zapłacę, ale każda tabela znika po 60 dniach. Wynik, który chcę zachować, muszę na czas zapisać jako sumę.

## Test mówi 0,9 s. A na prawdziwym telefonie?

Przed publikacją każdą podstronę mierzy Lighthouse. To jednak jeden, symulowany telefon. Nie mówi nic o kimś, kto otwiera CV na starszym urządzeniu i słabym zasięgu.

Dlatego u osób, które zgodziły się na statystyki, mierzę trzy wskaźniki Google: kiedy widać główną treść (LCP), jak szybko strona reaguje na kliknięcie (INP) i czy układ nie skacze (CLS). Narzędzie pomiarowe pochodzi z mojej domeny i pobiera się dopiero po zgodzie. Pozostali nie pobierają niczego.

Cloudflare ma do tego gotowy skrypt. Odrzuciłam go, bo byłby kolejnym odbiorcą danych.

> **Ile mnie to kosztuje.** Przy małym ruchu wyniki są tylko orientacyjne i opisują wyłącznie osoby ze zgodą. Safari i Firefox wysyłają dwa z trzech wskaźników.
