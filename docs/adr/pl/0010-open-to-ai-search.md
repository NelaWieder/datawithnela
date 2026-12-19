---
id: '0010'
title: 'Otwarta na wyszukiwarki i trening AI, z pomiarem zamiast założeń'
summary: 'Coraz więcej rekruterów pyta asystenta AI zamiast wyszukiwarki, więc stronę mogą czytać wszystkie boty AI, także te trenujące modele. Streszczenie w /llms.txt i dane strukturalne pomagają asystentom poprawnie opisać CV, a dziennik agentów AI pokazuje, z czego naprawdę korzystają.'
status: accepted
date: 2026-12-19
featured: false
---

# ADR-0010: Otwarta na wyszukiwarki i trening AI, z pomiarem zamiast założeń

## Kontekst

Strona istnieje po to, żeby znalazły ją osoby, które zatrudniają. Coraz
częściej pytają ChatGPT, Claude'a, Perplexity albo tryb AI Google („kto w
Polsce zajmuje się analityką produktową privacy-first?”), zamiast wpisywać
zapytanie w wyszukiwarkę. Każdy operator ma osobne boty z osobnymi
ustawieniami:

| Operator   | Wyszukiwanie i odpowiedzi           | Pobranie na prośbę użytkownika | Trening modeli        |
| :--------- | :---------------------------------- | :----------------------------- | :-------------------- |
| OpenAI     | `OAI-SearchBot`                     | `ChatGPT-User`                 | `GPTBot`              |
| Anthropic  | `Claude-SearchBot`                  | `Claude-User`                  | `ClaudeBot`           |
| Perplexity | `PerplexityBot`                     | `Perplexity-User`              | (brak opublikowanego) |
| Google     | `Googlebot` (AI Overviews, AI Mode) | (brak)                         | `Google-Extended`     |

Zablokowanie bota trenującego nie usuwa strony z odpowiedzi wyszukiwarki
tego samego operatora; to niezależne ustawienia (dokumentacja botów OpenAI i
Anthropic, grudzień 2026).

Decyzję ukształtowały jeszcze dwa fakty:

- Przewodnik Google po funkcjach generatywnej AI w wyszukiwarce
  (aktualizacja 2026-12-02) mówi, że opierają się one na zwykłym rankingu
  wyszukiwarki, nie wymagają specjalnych znaczników, a Google nie używa
  `llms.txt`. Podstawą widoczności w AI jest dobre SEO.
- Cloudflare potrafi blokować boty AI na brzegu sieci i dopisywać własne
  reguły do `robots.txt` (AI Crawl Control, zarządzany robots.txt).
  Ustawienie w panelu może więc po cichu nadpisać to repozytorium.

## Decyzja

- **Wszystkie boty są mile widziane, także trenujące.** Decyzja Neli:
  treść to publiczne CV napisane po to, żeby je czytano, a to, że modele
  znają je bez wyszukiwania na żywo, jest częścią celu. `robots.txt` mówi
  to wszystkim agentom, wymienia z nazwy główne boty AI i dodaje sygnały
  treści Cloudflare `search=yes, ai-input=yes, ai-train=yes`.
- **`/llms.txt`** powstaje przy buildzie z tych samych plików treści co CV:
  kim jest Nela, kompetencje, doświadczenie, projekty i wyróżnione decyzje z
  Labu z linkami. Kosztuje jeden mały plik i nie może rozjechać się ze
  stroną.
- **Dane strukturalne** (`Person`, `ProfilePage`, `WebSite`) opisują
  kompetencje (`knowsAbout`), wykształcenie i profile w innych serwisach
  (`sameAs`), bo do tego wyszukiwarki i asystenci dopasowują pytanie.
- **Ustawienia Cloudflare zostają na Allow** dla kategorii wyszukiwania AI,
  agentów i treningu, a zarządzany robots.txt pozostaje wyłączony
  (docs/operations.md).
- **Pomiar zamiast założeń.** Dziennik agentów AI (ADR-0007) już liczy
  żądania botów dla każdej ścieżki, także `/llms.txt`. Po kilku miesiącach
  liczniki pokażą, które boty przyszły i czy któryś czyta `llms.txt`.

## Rozważane alternatywy

| Opcja                                   | Dlaczego nie                                                                                    |
| :-------------------------------------- | :---------------------------------------------------------------------------------------------- |
| Wyszukiwanie AI tak, trening nie        | Ukrywa CV przed wiedzą modeli bez wyszukiwania na żywo; tekst ma być publiczny                  |
| Zostawić w `robots.txt` samo `Allow: /` | Dziś poprawne, ale intencja jest niewidoczna, a późniejsza szeroka reguła mogłaby zablokować AI |
| Bez `llms.txt`, bo Google go nie używa  | Czytają go agenci programistyczni i część narzędzi AI; jest tani, generowany i mierzalny        |
| Osobne strony lub FAQ pisane pod AI     | Google nazywa strony tworzone tylko pod odpowiedzi AI nadużyciem; źródłem jest samo CV          |

## Konsekwencje i kompromisy

- **Licencja bez zmian.** Wpuszczenie botów nie daje praw do treści:
  pozostają zastrzeżone (ADR-0000). W praktyce tekstu użytego do treningu
  nie da się wycofać.
- **Sygnały są dobrowolne.** `robots.txt` i sygnały treści to prośby, nie
  blokada; tu nie ma to znaczenia, bo niczego nie blokujemy.
- **Brak gwarancji cytowania.** Asystenci wybierają źródła według własnego
  rankingu. Dźwignie są te same co w wyszukiwarce: jasna, konkretna i
  aktualna treść, linki z LinkedIna i GitHuba oraz czas.
- **Jeszcze jedna strona do pilnowania.** `/llms.txt` powstaje z danych,
  więc jedyne ryzyko to format; pilnuje go test.

## Jak to sprawdzamy

- `tests/discoverability.spec.ts`: `robots.txt` wpuszcza każdy wymieniony bot AI i
  wskazuje sitemapę; `/llms.txt` jest zwykłym tekstem, zaczyna się od
  imienia i linkuje tylko do istniejących stron.
- Po publikacji: Cloudflare AI Crawl Control pokazuje boty jako dozwolone,
  a dziennik agentów AI ich wizyty dla każdej ścieżki.
