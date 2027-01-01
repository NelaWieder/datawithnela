---
title: '0 skryptów analitycznych bez zgody'
summary: 'Google Analytics i Mouseflow nie są nawet pobierane, dopóki ich nie włączysz w banerze. Odmowa to jedno kliknięcie, tak samo jak zgoda.'
---

# 0 skryptów analitycznych bez zgody

## Co uruchamia każda decyzja

| Decyzja              | Google Analytics 4 | Mouseflow  | Własne statystyki |
| :------------------- | :----------------- | :--------- | :---------------- |
| Przed decyzją        | 0                  | 0          | 0                 |
| „Odrzuć wszystkie”   | 0                  | 0          | 0                 |
| Tylko Statystyki     | **działa**         | 0          | **działa**        |
| Tylko Nagrania sesji | 0                  | **działa** | 0                 |
| „Akceptuj wszystkie” | **działa**         | **działa** | **działa**        |

0 oznacza, że narzędzie się nie uruchamia i nic nie wysyła. Każdy wiersz sprawdza automatyczny test, zanim zmiana trafi na stronę.

## Google ma dwa tryby zgody. Wybrałam ten, który daje mi mniej danych

Consent Mode v2 można wdrożyć na dwa sposoby. W trybie Advanced tagi Google ładują się od razu, a po odmowie nadal wysyłają sygnały, tylko bez cookies. Google szacuje na ich podstawie brakujące dane. W trybie Basic przed zgodą nie ładuje się nic.

Advanced kusi pełniejszymi raportami. Tyle że [modelowanie w GA4](https://support.google.com/analytics/answer/11161109) wymaga co najmniej 1000 zdarzeń dziennie od osób, które odmówiły, przez 7 dni, i 1000 użytkowników dziennie, którzy się zgodzili. Strona-CV nie ma takiego ruchu. Wysyłałabym więc do Google sygnały od osób, które powiedziały „nie”, i nic bym z tego nie miała.

Wybrałam Basic: Google Tag Manager jest pobierany dopiero po zgodzie na statystyki, a sygnały reklamowe są wyłączone na stałe.

> **Ile mnie to kosztuje.** GA4 nie widzi osób, które odmówiły, więc raporty są zaniżone. Odsetka zgód nie odczytam z GA4. Liczę go z własnej bazy decyzji, w której są też odmowy.

## Zgoda na statystyki nie jest zgodą na nagrywanie

Statystyki mówią, ile osób otworzyło stronę i co kliknęły. Nagranie sesji odtwarza ruchy kursora, przewijanie i kolejne kroki jednej osoby. Gdyby oba cele miały jeden przełącznik, nie dałoby się zgodzić na pierwszy bez drugiego. Dlatego nagrania mają własny.

W planie był Microsoft Clarity: darmowy i bez limitu nagrań. Przed wdrożeniem przeczytałam warunki. Według punktu 4.4(c) Microsoft jest niezależnym administratorem danych i może użyć ich między innymi do profili reklamowych. Ktoś, kto pozwala nagrać jedną wizytę na stronie-CV, raczej się tego nie spodziewa.

Wybrałam Mouseflow, który przetwarza dane tylko na moje polecenie i przechowuje je w UE przez miesiąc.

> **Ile mnie to kosztuje.** Limit 500 sesji miesięcznie zamiast braku limitu i jeszcze jeden przełącznik w banerze.

## Jak wykazać zgodę, nie wiedząc, kto jej udzielił

RODO wymaga, żebym umiała wykazać zgodę. Zrzut poprawnie ustawionego banera nie wystarczy. Trzeba pokazać, kiedy ktoś zdecydował, w jaki sposób i co wtedy widział. Dlatego każda decyzja, także odmowa, to jeden wiersz w bazie w UE. Tak wyglądają najważniejsze pola w przykładowym, wymyślonym wierszu:

| Pole             | Wartość                                | Co z tego wiem                                |
| :--------------- | :------------------------------------- | :-------------------------------------------- |
| `consent_id`     | `3f0c9a52-7b1e-4d86-9c40-5e2a81d7f613` | losowy numer, który widać w ustawieniach      |
| `decided_at`     | `2027-01-01T18:42:07.315Z`             | kiedy, według przeglądarki                    |
| `received_at`    | `2027-01-01T18:42:07.502Z`             | kiedy, według serwera                         |
| `policy_version` | `3.1`                                  | która polityka obowiązywała                   |
| `banner_hash`    | `e6fc6a56cd522cdf`                     | dokładny tekst banera, z publicznego archiwum |
| `site_version`   | `4cec9a9`                              | dokładna wersja kodu                          |
| `method`         | `save_settings`                        | którym przyciskiem                            |
| `statistics`     | `granted`                              | zgoda na statystyki                           |
| `recordings`     | `denied`                               | brak zgody na nagrania                        |

Nie ma tu adresu IP, kraju ani informacji o przeglądarce. Kto chce się powołać na swoją decyzję, podaje numer, który widzi w ustawieniach prywatności. Zmiana zdania nie nadpisuje wiersza: wycofanie zgody to nowy wiersz.

> **Ile mnie to kosztuje.** Bez tego numeru nie powiążę decyzji z osobą. A gdy moje API ma awarię, dowodu może zabraknąć, bo wybór odwiedzającego działa od razu i nie czeka na zapis.

## Testy były zielone, a obcy skrypt i tak się pojawił

Po pierwszym wdrożeniu kontrola żywej strony wykazała na każdej podstronie skrypt, którego nie ma w moim kodzie. Cloudflare, czyli hosting, domyślnie dokleja własne statystyki, także przed zgodą. Testy przed publikacją nie mogły tego zobaczyć, bo skrypt powstawał dopiero na serwerze. Test po wdrożeniu też go przeoczył: Cloudflare dodaje go tylko prawdziwym przeglądarkom.

Wyłączyłam tę funkcję. Test po każdym wdrożeniu pobiera teraz strony tak jak Chrome i zgłasza błąd, gdy znajdzie skrypt spoza mojego kodu.
