---
id: '0016'
title: 'Lab jako strona startowa i cztery tematy'
summary: 'Lab łączył na jednej stronie pięć różnych rzeczy i trudno było w nim znaleźć sens. Teraz krótka strona startowa mówi, czym jest Lab, a każdy temat ma własną podstronę, która odpowiada na jedno pytanie.'
status: accepted
date: 2026-12-27
---

# ADR-0016: Lab jako strona startowa i cztery tematy

## Kontekst

Pierwszy plan zakładał trzy podstrony na język, żeby projekt się nie
rozrastał. Lab był więc jedną stroną, a każda nowa rzecz trafiała na jej
koniec: case study o zgodzie, decyzje, plan pomiaru, audyt UX i opis pracy
z AI. Na telefonie zajmował 16 ekranów i miał 24 zwinięte panele. Wstęp od razu
mówił o narzędziach, więc nie było jasne, czym Lab jest. Decyzje stały osobno,
z dala od tematu, którego dotyczyły.

## Decyzja

- `/lab` to strona startowa: jedno zdanie o tym, czym jest Lab, i cztery tematy
  zapisane jako pytania.
- Każdy temat ma podstronę: zgoda i prywatność, pomiar i dane, UX i badania,
  praca z AI. Menu tematów jest widoczne na każdej z nich.
- Decyzje (ADR) są pokazane przy swoim temacie. Wskazuje go pole `topic`
  w pliku decyzji. Decyzje czysto techniczne zostają w repozytorium.
- Nowe treści dołączają do jednego z czterech tematów. Nowy temat wymaga
  nowego ADR, tak jak dotąd nowa podstrona.

## Rozważane alternatywy

- **Jedna strona ze spisem tematów.** Najmniejsza zmiana, ale strona byłaby
  jeszcze dłuższa: prawie 20 ekranów na telefonie.
- **Tematy w głównym menu, obok CV.** Najkrótsza droga do tematu, ale CV
  byłoby jedną z pięciu pozycji, a na telefonie menu trzeba by schować pod
  przyciskiem.

## Konsekwencje i kompromisy

- Przeczytanie całego Labu wymaga przejścia między stronami. Każdy temat
  kończy się linkiem do następnego.
- Strona ma 14 adresów zamiast 6. Listę adresów ma jeden plik, a korzystają
  z niego menu, mapa strony, własne statystyki i testy.
- Statystyki pokażą, który temat ludzie otwierają. Wcześniej wszystkie były
  jedną odsłoną.
- Zmiana weszła przed otwarciem strony dla wyszukiwarek, więc żaden
  zaindeksowany adres nie przestał działać.

## Jak to sprawdzamy

- `tests/lab-pages.spec.ts`: ze strony startowej da się przejść przez wszystkie
  tematy i wrócić, oba menu pokazują, gdzie jest odwiedzający, a menu tematów
  mieści się na ekranie 320 px.
- Testy prywatności, dostępności i SEO oraz budżet Lighthouse obejmują każdy
  adres z listy, więc nowej podstrony nie da się pominąć.
- Czy podział jest zrozumiały dla innych, pokaże dopiero badanie z ludźmi.
