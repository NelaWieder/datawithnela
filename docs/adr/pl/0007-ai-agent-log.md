---
id: '0007'
title: 'Dziennik agentów AI, który nigdy nie zapisuje ludzi'
summary: 'Strona liczy, jak często agenci AI, np. ChatGPT czy Claude, czytają każdą podstronę, jako dzienne sumy dla każdego bota. Żądania ludzi są rozpoznawane w pamięci i odrzucane, więc o odwiedzających nic nie jest zapisywane.'
status: proposed
date: 2026-12-18
featured: false
---

# ADR-0007: Dziennik agentów AI, który nigdy nie zapisuje ludzi

## Kontekst

Coraz więcej osób trafia na CV przez asystenta AI zamiast przez wyniki
wyszukiwania: asystent pobiera stronę i ją streszcza. Google Analytics tych
wizyt nie widzi, bo agenci nie uruchamiają JavaScriptu, i widzieć nie
powinien: GA4 działa tylko po zgodzie człowieka (ADR-0002). Pytanie, na które
chce odpowiedzieć Lab, jest jednak pytaniem produktowym: które podstrony
czytają agenci AI, jak często i czy to się zmienia po aktualizacji treści?

Warunki ustalone przed projektem (CLAUDE.md, sekcja 7):

1. Żądania ludzi są rozpoznawane w pamięci i odrzucane. Nic o nich nie jest
   zapisywane, nawet licznik.
2. Bez adresu IP i bez surowego user-agenta, także dla botów.
3. Ścieżki zapisywane bez query stringa, który może zawierać dane osobowe
   (np. adres e-mail w udostępnionym linku).

## Decyzja

- Worker uruchamia się jako pierwszy dla każdej strony
  (`run_worker_first: ["/*", "!/_astro/*"]`) i przekazuje ją bez zmian ze
  statycznych plików. Pliki builda z hashem w nazwie do niego nie trafiają.
- Porównuje nagłówek `User-Agent` z listą znanych tokenów
  (`worker/agents.ts`, na podstawie listy botów Cloudflare AI Crawl Control):
  crawlery AI, wyszukiwarki AI, asystenci AI i klasyczne wyszukiwarki dla
  porównania.
- Dla znanego bota, już po wysłaniu odpowiedzi, dodaje jeden do dziennego
  licznika w D1: `day`, `agent` (token, np. `GPTBot`), `path` bez query
  stringa, `hits`. Każda ścieżka, która nie zwróciła strony, liczy się jako
  `(not found)`, więc bot sprawdzający wymyślone adresy dodaje jeden wiersz
  dziennie, a nie tysiące.
- Dla każdego innego żądania po odpowiedzi nie dzieje się nic.
- Nieudany zapis jest pomijany. Strona nigdy nie czeka na D1 i od niej nie
  zależy.
- Liczniki są usuwane po 25 miesiącach: tyle, żeby porównać ten sam miesiąc
  w dwóch kolejnych latach.
- Uzupełnieniem jest Cloudflare AI Crawl Control (bezpłatny): weryfikuje boty
  po ich sieci, czego user-agent nie potrafi.

## Rozważane alternatywy

| Opcja                                     | Dlaczego nie                                                                                 |
| :---------------------------------------- | :------------------------------------------------------------------------------------------- |
| Tylko Cloudflare AI Crawl Control         | Zweryfikowane dane, ale zostają w panelu; Lab nie może ich odpytać ani opublikować           |
| Zapis każdego żądania bota z godziną      | Więcej szczegółów, niż wymaga pytanie; wystarczą dzienne sumy                                |
| Zapis user-agenta i klasyfikacja później  | Surowy user-agent człowieka to dokładnie to, co wyklucza warunek 2                           |
| Wysyłka do GA4 przez Measurement Protocol | Dane o żądaniach trafiałyby do Google bez zgody; sprzeczne z ADR-0002                        |
| Workers Analytics Engine zamiast D1       | Dobre do liczników, ale to drugi magazyn danych do opisania; D1 już przechowuje dowody zgody |

## Konsekwencje i kompromisy

- **Deklarowana, nie zweryfikowana tożsamość.** Każdy może wysłać `GPTBot`
  w user-agencie. Dla strony osobistej liczby są orientacyjne; obok nich Lab
  pokaże zweryfikowany ruch z AI Crawl Control.
- **Limity darmowego planu.** Każde żądanie strony uruchamia teraz Workera:
  100 000 żądań dziennie na Workers Free, potem strony dostają błąd HTTP 429
  zamiast treści. Ruch tej strony jest o kilka rzędów wielkości mniejszy.
  Gdyby to się zmieniło, poprawka to jedna linia: przywrócenie
  `run_worker_first` do `["/", "/api/*"]`.
- **Wspólny limit zapisów.** Każde żądanie bota to jeden zapis w D1, z tej
  samej puli 100 000 dziennie co dowody zgody. Zalew botów mógłby ją
  wyczerpać; zgoda nadal działa (fail-open, ADR-0003), a bota można
  zablokować regułą WAF albo w AI Crawl Control.
- **Dane osobowe i zgoda.** User-agent jest odczytywany przy każdym żądaniu,
  także ludzi, ale tylko porównywany z listą w pamięci i nigdy nie zapisywany.
  Pobrania przez asystentów, np. `ChatGPT-User`, przychodzą z serwerów
  operatora, nie z urządzenia człowieka. Tabela nie zawiera danych o żadnej
  osobie, więc polityka prywatności nie potrzebuje nowego celu; czy wspomnieć
  o dzienniku dla przejrzystości, to otwarte pytanie do przeglądu.
- **Lista się starzeje.** Nowi agenci pojawiają się co kilka miesięcy. Lista
  to dane w jednym pliku, z testem, że żaden token nie zostanie pomylony
  z innym.

## Jak to sprawdzamy

- `worker/agents.test.ts`: żądanie przeglądarki niczego nie zapisuje; żądanie
  bota jest obsłużone bez zmian i policzone bez query stringa; brakujące
  strony liczą się jako `(not found)`; nieudany zapis nie psuje strony;
  tokeny są dopasowywane jako całe słowa.
- `tests/agent-log-contract.test.ts`: tabela w D1 ma dokładnie `day`,
  `agent`, `path`, `hits` i żadnej kolumny, która mogłaby przechować adres
  IP, user-agenta, query string albo znacznik czasu.
- Lokalnie przez `wrangler dev`: żądania z user-agentem przeglądarki
  zostawiają tabelę pustą, a nagłówki bezpieczeństwa z `public/_headers` są
  obecne na stronach przekazywanych przez Workera.
