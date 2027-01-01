---
id: '0009'
title: 'Własne statystyki jako dzienne liczniki, obok GA4'
summary: 'Po zgodzie na Statystyki strona liczy też wyświetlenia i zdarzenia na własnym serwerze, jako dzienne sumy bez żadnego identyfikatora. Porównanie tych liczb z Google Analytics pokazuje, na ile wiarygodne jest każde źródło.'
status: accepted
date: 2026-12-19
topic: measurement
---

# ADR-0009: Własne statystyki jako dzienne liczniki, obok GA4

## Kontekst

Google Analytics 4 to podstawowe narzędzie analityki produktowej, ale jego
liczby nie są prawdą absolutną: przeglądarki i rozszerzenia go blokują,
Consent Mode Basic bez zgody nie wysyła niczego, a GA4 przetwarza dane po
swojemu (progi, sesje, modelowanie). Analityczka produktowa powinna umieć
powiedzieć, na ile można ufać raportowi z GA4. Lab odpowiada na to drugim,
niezależnym pomiarem tych samych zdarzeń (CLAUDE.md, sekcja 7, R6).

Warunki ustalone przed projektem:

1. Własne statystyki działają tylko po zgodzie na Statystyki, tej samej co
   GA4 (decyzja z 15.12.2026).
2. Ten sam kontrakt danych co GA4: zdarzenia z `src/data/tracking-plan.ts`
   plus wyświetlenia stron. Wyjątkiem są pomiary szybkości, które trafiają
   tylko do GA4 (ADR-0013).
3. Nic, co pozwoliłoby wyróżnić osobę: bez identyfikatora, adresu IP,
   user-agenta i query stringa.

## Decyzja

- Przeglądarka wysyła zdarzenia trafiające do dataLayer oraz
  wyświetlenie strony do `POST /api/events` we własnym Workerze, tylko gdy
  GTM działa po zgodzie, a zapisana decyzja nadal obejmuje Statystyki.
- Worker zapisuje w tabeli D1 `site_events` **wyłącznie dzienne liczniki**:
  dzień, zdarzenie, podstronę, `detail` z parametrów, które w planie pomiaru
  mają zamkniętą listę wartości, i liczbę wystąpień. Parametry z dowolnym
  tekstem są odrzucane, a nieznane adresy liczone jako `(other)`, więc tabela
  rośnie o najwyżej kilkaset wierszy dziennie.
- Endpoint ma te same zabezpieczenia co `/api/consent` (metoda, Origin, typ
  treści, rozmiar, ścisły schemat).
- **Dzienny budżet zapisów** (`worker/budget.ts`, tabela `write_budget`)
  ogranicza ten licznik i dziennik agentów AI do 10 000 zliczeń dziennie
  każdy. Jedno zliczenie to dwa zapisy, więc razem zużywają najwyżej 40%
  ze 100 000 darmowych zapisów D1 i dla dowodów zgody zawsze zostaje miejsce.
  Sprawdzenie budżetu czyta jeden wiersz, więc pozostaje tanie. To zamyka też
  lukę w ADR-0007: każdy może wysyłać żądania, podając się za bota.
- Liczniki są usuwane po 25 miesiącach, tak jak dziennik agentów AI.

## Rozważane alternatywy

- **Pojedyncze zdarzenia z identyfikatorem sesji lub osoby.** Pozwoliłyby na
  lejki i sesje, ale tworzą pseudonimowy profil każdej osoby, czyli więcej,
  niż potrzeba do porównania. Odrzucone.
- **Cloudflare Web Analytics.** Nie używa cookies, ale to skrypt strony
  trzeciej, który odczytuje dane z przeglądarki. Według wytycznych EDPB
  2/2023 taki odczyt też może wymagać zgody, więc brak cookies nie zwalnia
  z pytania o nią. Nie korzysta też z kontraktu danych. Odrzucone.
- **Liczenie po stronie serwera z żądań stron, bez zgody.** Rozszerzenia by go
  nie blokowały, ale mierzy żądania, a nie czytanie, i byłoby sprzeczne
  z decyzją, że własna analityka działa tylko po zgodzie. Widok serwerowy już
  istnieje jako zbiorcze statystyki ruchu Cloudflare.

## Konsekwencje i kompromisy

- Porównanie z GA4 odbywa się na poziomie dziennych sum dla zdarzenia
  i podstrony: wystarczy, żeby zmierzyć rozbieżność, ale nie żeby wyjaśniać
  pojedyncze sesje.
- Rozszerzenia blokujące także `/api/events` obniżą obie liczby; rozbieżność
  pokaże wtedy tylko to, co GA4 traci sam.
- Złośliwy skrypt może zawyżyć liczniki, ale nie doda wierszy spoza znanych
  podstron i wartości ani nie wyczerpie zapisów bazy. Po wyczerpaniu budżetu
  reszta dnia nie jest liczona, więc porównanie z GA4 musi pomijać takie dni
  (widać je w tabeli `write_budget`).
- Reguła WAF Rate Limiting powinna obejmować `/api/events` obok
  `/api/consent` (docs/operations.md).

## Jak to sprawdzamy

- `worker/events.test.ts`: dozwolone żądanie dodaje jeden do dziennego
  licznika; inne originy, metody, treści i zbyt duże żądania nic nie zapisują;
  dowolny tekst i nieznane adresy nigdy nie trafiają do bazy; cron usuwa stare
  liczniki.
- `worker/budget.test.ts`: budżet działa na SQLite, silniku D1: zliczenia
  do dziennego limitu, potem żadne; osobny budżet dla licznika i dnia.
- `tests/site-events-contract.test.ts`: tabela ma dokładnie pięć kolumn
  zbiorczych i żadnej, która mogłaby przechować identyfikator, IP albo czas.
- `tests/consent.spec.ts`: żadnego żądania do `/api/events` przed zgodą ani
  po odmowie; wyświetlenie strony po zgodzie; nic po wycofaniu zgody.
