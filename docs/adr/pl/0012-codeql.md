---
id: '0012'
title: 'Automatyczna analiza bezpieczeństwa kodu (CodeQL)'
summary: 'Każda zmiana w kodzie jest automatycznie sprawdzana pod kątem typowych luk bezpieczeństwa, zanim trafi na stronę. To druga para oczu dla kodu pisanego z pomocą AI, darmowa dla publicznych repozytoriów i działająca wyłącznie po stronie GitHuba.'
status: accepted
date: 2026-12-20
featured: false
---

# ADR-0012: Automatyczna analiza bezpieczeństwa kodu (CodeQL)

## Kontekst

Kod tej strony powstaje z pomocą AI, a Nela nie czyta każdej linijki.
Przegląd opiera się na opisie PR, podglądzie i testach w CI. Testy
sprawdzają to, co ktoś przewidział (np. „przed zgodą zero żądań do Google”),
ale nie szukają luk, o których nikt nie pomyślał.

Badania z 2025–2026 r. zgodnie wskazują, że kod generowany przez AI częściej
zawiera typowe błędy bezpieczeństwa, np. dane wejściowe trafiające bez
sprawdzenia do zapytania SQL. Thoughtworks Technology Radar przez trzy edycje
ostrzegał przed bezrefleksyjnym przyjmowaniem takiego kodu i zalecał
wbudowanie analizy statycznej w codzienną pracę. Po atakach na łańcuch
dostaw w 2025 r. (przejęta akcja `tj-actions/changed-files`, robak
Shai-Hulud w npm) celem stały się też same workflowy GitHub Actions.

Strona ma dwa miejsca, gdzie dane z zewnątrz trafiają do kodu: `/api/consent`
i `/api/events` w Workerze (zapis do D1), oraz workflowy CI, które dostają
tytuły i treści PR-ów.

## Decyzja

CodeQL (narzędzie GitHuba do analizy statycznej) sprawdza repozytorium przy
każdym PR, każdym pushu na `main` i raz w tygodniu:

- **Języki:** `javascript-typescript` (Worker, skrypty, kod strony) i
  `actions` (workflowy w `.github/workflows/`).
- **Zestaw reguł:** `security-extended`, czyli szerszy niż domyślny, bo kod
  jest mały i fałszywe alarmy łatwo przejrzeć.
- **Konfiguracja w repozytorium** (`.github/workflows/codeql.yml`), a nie
  „default setup” klikany w ustawieniach. Plik jest częścią przeglądu PR,
  akcje są przypięte do skrótu SHA i aktualizowane przez Dependabota, tak jak
  reszta CI.
- **Uprawnienia minimalne:** odczyt kodu i zapis wyników do zakładki
  Security. Żadnych sekretów.
- **Na start CodeQL nie blokuje scalenia.** Wynik widać przy PR, a alert
  wymaga decyzji: poprawić albo opisać, dlaczego to fałszywy alarm. Po
  kilku tygodniach bez fałszywych alarmów można dodać go do wymaganych
  sprawdzeń w regule `protect-main`.

## Rozważane alternatywy

- **Bez analizy statycznej, tylko testy i przegląd.** Taniej, ale nikt nie
  szuka luk, których nie przewidziano w testach. Przy kodzie z AI to luka w
  procesie.
- **Default setup CodeQL** (włączenie w ustawieniach jednym kliknięciem).
  Prostsze, ale konfiguracja żyje poza repozytorium, czyli wbrew zasadzie
  docs-as-code: przegląd PR jej nie widzi.
- **Semgrep, SonarCloud, Snyk.** Dobre narzędzia, ale wymagają konta u
  kolejnego dostawcy i wysyłania kodu poza GitHuba. CodeQL działa tam, gdzie
  kod już jest, i jest darmowy dla publicznych repozytoriów.
- **Reguły bezpieczeństwa w ESLint.** Uzupełnienie, nie zamiennik: ESLint
  patrzy na pojedyncze pliki, CodeQL śledzi przepływ danych między plikami
  (np. od żądania HTTP do zapytania w D1).

## Konsekwencje i kompromisy

- Każdy PR ma dwa dodatkowe sprawdzenia (kilka minut, równolegle z CI).
- CodeQL nie analizuje skryptów wewnątrz plików `.astro`. Logika z
  przetwarzaniem danych jest w plikach `.ts` (`src/lib/`, `worker/`), więc
  ta luka jest mała, ale istnieje.
- Fałszywe alarmy wymagają odpowiedzi (poprawka albo uzasadnione
  odrzucenie w zakładce Security). To świadomy koszt.
- Analiza statyczna nie zastępuje testów prywatności ani przeglądu: nie wie,
  że GTM nie może załadować się przed zgodą. Uzupełnia je.
- Nic nie zmienia się na stronie: CodeQL działa wyłącznie w GitHubie, nie
  dodaje żadnego zasobu, cookie ani dostawcy w `vendors.ts`.

## Jak to sprawdzamy

- PR z tym ADR pokazuje dwa sprawdzenia: `CodeQL (javascript-typescript)` i
  `CodeQL (actions)`, oba zielone.
- Zakładka **Security › Code scanning** w repozytorium pokazuje wyniki z
  gałęzi `main` po scaleniu i co tydzień.
- Każdy otwarty alert ma decyzję w ciągu tygodnia: poprawkę w PR albo
  odrzucenie z uzasadnieniem.
