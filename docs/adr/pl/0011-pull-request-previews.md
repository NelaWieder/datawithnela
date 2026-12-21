---
id: '0011'
title: 'Podgląd każdej zmiany przed scaleniem, oddzielony od produkcji'
summary: 'Każdy pull request dostaje własny adres testowy, więc zmianę widać na prawdziwym telefonie, zanim trafi na stronę. Podgląd ma osobną bazę testową i nigdy nie ładuje Google Analytics ani Mouseflow, więc testy nie mieszają się z danymi odwiedzających.'
status: accepted
date: 2026-12-20
featured: false
---

# ADR-0011: Podgląd każdej zmiany przed scaleniem, oddzielony od produkcji

## Kontekst

Do tej pory zmianę można było obejrzeć tylko lokalnie (`wrangler dev`) albo
w Codespace. To nie wystarcza, żeby sprawdzić ją na prawdziwym telefonie,
z czytnikiem ekranu albo pokazać komuś do oceny. Po scaleniu do `main`
zmiana idzie od razu na produkcję, więc brakowało kroku pośredniego.

Cloudflare Workers oferuje od września 2026 Worker Previews (open beta):
osobne wdrożenia dla gałęzi i pull requestów pod tym samym Workerem, z
własnymi zmiennymi i powiązaniami. Adresy na `workers.dev` wysyłają nagłówek
`X-Robots-Tag: noindex`. Plan Free pozwala na 100 podglądów na Workera.

## Decyzja

- Każdy pull request z tego repozytorium dostaje podgląd `pr-<numer>` pod
  adresem `pr-<numer>-datawithnela.<subdomena konta>.workers.dev`. Tworzy go
  job „Preview on Cloudflare” w CI, z tych samych plików, które przeszły
  testy, i dopisuje adres w komentarzu do PR.
- Podgląd ma **osobną bazę D1** `datawithnela-preview` w jurysdykcji UE.
  Kliknięcia testowe nigdy nie trafiają do dowodów zgody.
- Na hostach `*.workers.dev` kod strony **nigdy nie ładuje GTM ani
  Mouseflow** (`src/lib/environment.ts`), także po zgodzie. Produkcyjne
  GA4 i Mouseflow widzą tylko prawdziwych odwiedzających.
- `/api/consent` przyjmuje zapisy wyłącznie z adresu danego podglądu
  (`ALLOWED_ORIGINS` ustawiane przez CI), tak jak na produkcji tylko z
  `datawithnela.com`.
- Po zamknięciu PR podgląd jest usuwany, a dane testowe starsze niż 30 dni
  znikają z bazy podglądów.
- Ustawienia podglądów są w repozytorium (`wrangler.jsonc`, blok
  `previews`); CI pomija ustawienia z panelu Cloudflare.
- Podglądy włącza zmienna repozytorium `PREVIEWS_ENABLED`, tak jak publikację
  włącza `DEPLOY_ENABLED`.

## Rozważane alternatywy

- **Jeden stały staging** (osobny Worker): dwie otwarte zmiany nadpisują się
  nawzajem, a staging trzeba ręcznie aktualizować.
- **Adresy wersji** (`wrangler versions upload`): korzystają z produkcyjnej
  bazy, więc test zapisałby się jako dowód zgody.
- **Tylko test lokalny**: nie sprawdza prawdziwego telefonu ani sieci
  Cloudflare.
- **Cloudflare Access przed podglądem**: treść i tak jest publiczna w
  repozytorium, a `noindex` chroni przed wyszukiwarkami. Do rozważenia, gdy
  podgląd będzie zawierał coś niepublicznego.

## Konsekwencje i kompromisy

- Podgląd nie mierzy niczego w GA4 ani Mouseflow, więc te narzędzia testujemy
  na produkcji w trybie podglądu GTM (docs/gtm-setup.md). Eksperyment Consent
  Mode Advanced zostaje w R4 jako osobny staging.
- Włączenie `preview_urls` udostępnia też adresy wersji produkcyjnych na
  `workers.dev`. Nie zapisują zgód (inny origin), nie ładują GTM ani
  Mouseflow i mają `noindex`.
- Worker Previews są w open beta: format odpowiedzi Wranglera może się
  zmienić. CI sprawdza, czy adres z Cloudflare zgadza się z oczekiwanym, i
  zatrzymuje się z czytelnym błędem.
- Pull requesty z forków i od Dependabota nie dostają podglądu, bo nie mają
  dostępu do sekretów Cloudflare.

## Jak to sprawdzamy

- Test jednostkowy `tests/environment.test.ts`: hosty `workers.dev` są
  rozpoznawane jako podgląd, produkcja i localhost nie.
- `scripts/check-preview-config.ts` zatrzymuje podgląd, dopóki baza testowa
  nie istnieje albo dwa pliki konfiguracji wskazują różne bazy.
- Po pierwszym podglądzie: skaner prywatności na adresie podglądu
  (`SITE_URL=<adres> npm run test:e2e -- tests/privacy.spec.ts`) i ręcznie w
  DevTools: po „Akceptuj wszystkie” zero żądań do Google i Mouseflow.
