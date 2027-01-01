---
title: 'AI uznała plik za poprawny. Błąd znalazłam ja'
summary: 'AI pisze tu kod i testy. Najwięcej o tej współpracy mówią miejsca, w których nie przyjęłam pierwszej odpowiedzi.'
---

# AI uznała plik za poprawny. Błąd znalazłam ja

## Pierwsza wersja i to, co z niej zostało

| Sprawa           | Pierwsza wersja                   | Po mojej decyzji                            |
| :--------------- | :-------------------------------- | :------------------------------------------ |
| Import do GTM    | „Plik jest poprawny”              | **Zatrzymany przed publikacją**             |
| Dowód zgody      | Bez tego, co widział odwiedzający | **Da się odtworzyć, co widział**            |
| Usuwanie e-maili | Obietnica w polityce              | **Działający skrypt**                       |
| Motyw strony     | Zapamiętany na stałe, bez pytania | **Pamiętany tylko za zgodą**                |
| Logo             | Dwie rundy propozycji AI          | **Mój pomysł: wykres w kształcie litery N** |

AI jest wykonawcą i partnerem do rozmowy. Cele, zasady i decyzje są moje, a każdy commit napisany z pomocą Claude’a jest oznaczony w historii repozytorium.

## Import wyglądał dobrze, a wyłączyłby moje ustawienia

Google Tag Manager decyduje, co strona wysyła do Google Analytics. AI przygotowała plik, który miał skonfigurować całość jednym importem, obejrzała podgląd zmian i uznała go za poprawny.

Zaimportowałam go najpierw do osobnego obszaru roboczego, czyli kopii, która nie działa na stronie. Zauważyłam tam, że ustawienia kontenera nie widzą mojej usługi GA4. Zakwestionowałam ocenę AI i miałam rację: plik zastępował usługę docelową starszym tagiem Google, którego te ustawienia nie obejmują. Po cichu przestałaby działać między innymi reguła, która oznacza mój własny ruch.

Nic nie trafiło na stronę. Pełny plik usunęłam z projektu. Dziś importuję po jednym zdarzeniu i dołączam je do istniejącej konfiguracji, zamiast ją zastępować.

> **Co z tego zostało.** Każdy import trafia najpierw do osobnego obszaru roboczego. O publikacji decyduje to, co tam widzę, a nie ocena AI.

## Dowód zgody, który dowodził za mało

Pierwsza propozycja AI zapisywała decyzję, ale nie pozwalała pokazać, co dokładnie ktoś wtedy widział. Gdyby ktoś zapytał o to za rok, nie umiałabym odtworzyć banera, na który odpowiedział.

Przeczytałam wytyczne Europejskiej Rady Ochrony Danych i zalecenia francuskiego CNIL, a potem dodałam cztery rzeczy:

- **Czas serwera**, bo zegar w przeglądarce można przestawić.
- **Wersję kodu**, z której zbudowano baner.
- **Sposób decyzji**, czyli który przycisk został użyty.
- **Archiwum tekstów banera**, publiczne, z każdą wersją słowo w słowo.

> **Co z tego zostało.** Kluczowe tezy prawne sprawdzam w przepisach i wytycznych, a nie w odpowiedzi AI.

## Polityka obiecywała coś, czego nikt nie robił

W polityce prywatności pojawiło się zdanie, że korespondencja jest usuwana po określonym czasie. Nie istniało jednak nic, co by ją usuwało.

Skreślenie zdania byłoby najprostsze, ale chciałam, żeby było prawdziwe. Skrypt, który kasuje e-maile, może też skasować nie te, co trzeba. Postawiłam więc dwa warunki: ma filtrować po adresie odbiorcy i mieć tryb podglądu, w którym tylko wypisuje, co by usunął. Kasowanie włączyłam dopiero wtedy, gdy na liście były wyłącznie właściwe wiadomości.

> **Co z tego zostało.** Po każdej zmianie filtra podgląd uruchamia się od nowa, zanim skrypt cokolwiek usunie.
