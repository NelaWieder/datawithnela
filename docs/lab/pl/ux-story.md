---
title: 'Wszystkie testy były zielone, a strona i tak miała błędy'
summary: 'Automatyczny test sprawdza to, o co go zapytam. Te błędy wyszły dopiero przy mierzeniu i oglądaniu strony tak, jak widzi ją odwiedzający.'
---

# Wszystkie testy były zielone, a strona i tak miała błędy

## Co było, a co jest

| Co sprawdzałam                                             | Było               | Jest                   |
| :--------------------------------------------------------- | :----------------- | :--------------------- |
| Szerokość „Akceptuj” do „Odrzuć” na telefonie              | 2 : 1              | **1 : 1**              |
| Czas do pokazania największego elementu na telefonie (LCP) | 2,6 s              | **0,9 s**              |
| Wczytania z czarnym tekstem na ciemnym tle, silnik Safari  | 25&nbsp;z&nbsp;316 | **0&nbsp;z&nbsp;264**  |
| Obszar dotyku małych linków i przełączników                | poniżej 44 px      | **od&nbsp;44&nbsp;px** |

Wszystkie liczby pochodzą z pomiarów w przeglądarce testowej przed poprawką i po niej.

## Test mówił „równe”, a „Akceptuj” było dwa razy szersze

Odmowa miała być tak samo łatwa jak zgoda. Pilnował tego test, który porównywał style obu przycisków zapisane w kodzie. Były identyczne, więc test był zielony.

Na telefonie przyciski układały się jednak inaczej i „Akceptuj wszystkie” zajmowało dwa razy więcej miejsca. Większy przycisk podpowiada odpowiedź, a wybór miał być równy.

Wyrównałam przyciski i zmieniłam sam test. Teraz mierzy je na ekranie w pięciu szerokościach, od 320 do 1280 px, w obu językach. Najpierw uruchomiłam go na starej wersji, żeby upewnić się, że wykrywa ten błąd. Wykrył.

> **Ile mnie to kosztuje.** Na najwęższych telefonach „Akceptuj wszystkie” łamie się na dwie linie. Wolę to niż nierówny wybór.

## Najwolniejszym elementem CV był baner zgody

Google mierzy, po jakim czasie widać największy element na ekranie (LCP). Na telefonie wychodziło 2,6 s, a tym elementem nie było moje CV, tylko baner. Czekał na pobranie skryptu, który miał sprawdzić, czy ktoś już podjął decyzję.

Teraz baner jest częścią strony i pokazuje się razem z nią. O tym, czy go ukryć, decyduje krótki fragment kodu, który tylko odczytuje zapisaną decyzję. Ten sam pomiar daje 0,9 s.

Dodałam też granicę: zmiana, po której największy element pojawia się później niż po 2,5 s, nie przejdzie testów.

> **Ile mnie to kosztuje.** Pomiar waha się między uruchomieniami, więc liczy się najlepszy z trzech. Małe spowolnienie może się przez to prześlizgnąć, duże już nie.

## Czarny tekst na ciemnym tle, ale tylko w silniku Safari

Testy działały w jednej przeglądarce, Chromium. Gdy uruchomiłam je także w Firefoksie i WebKit, czyli silniku Safari, wyszedł błąd, którego wcześniej nie pokazał żaden test: przy ciemnym motywie część tekstu zostawała czarna. Dotyczyło to osób, które w systemie ograniczyły animacje. W pomiarze z tym ustawieniem błąd pojawił się w 25 z 316 wczytań.

Powodem było ułatwienie właśnie dla nich. Zamiast wyłączyć animacje, strona skracała je do setnej części milisekundy, a WebKit czasem gubił się w połowie zmiany koloru. Teraz animacje są po prostu wyłączone. Po poprawce: 0 z 264.

Każda zmiana przechodzi dziś testy w trzech przeglądarkach.

> **Ile mnie to kosztuje.** Testy trwają dłużej, a silnik Safari to nadal nie to samo co prawdziwy iPhone.

## Odrzuciłam zalecenie, które psuło wygląd

Zalecenie mówi: najwyżej 75 znaków w linii, bo dłuższe trudniej się czyta. Wdrożyłam je i połowa każdej szerokiej karty była pusta. Strona wyglądała źle.

Porównałam trzy warianty na zrzutach i wybrałam etykiety po lewej, a opis po prawej. Karta jest wypełniona, a punkty można przejrzeć po samych nazwach.

> **Ile mnie to kosztuje.** Na komputerze linie mają do około 110 znaków, czyli więcej, niż mówi zalecenie.
