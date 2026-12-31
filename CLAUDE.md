# CLAUDE.md — datawithnela.com

> Instrukcja dla Claude'a pracującego w tym repozytorium. Źródło prawdy o celach, architekturze i zasadach.
> Wersja: 1.17 (2026-12-31). Zmiany w tym pliku tylko za zgodą Neli, z podniesieniem wersji i wpisem w historii na końcu.

## 1. Po co istnieje ten projekt

Dwujęzyczna (PL/EN) strona-CV Neli Wieder oraz publiczny **Privacy & Analytics Lab**: działający, sprawdzalny dowód, że Nela potrafi zaprojektować, uzasadnić i dowieźć produkt analityczny end-to-end w modelu privacy-first.

- **Pozycjonowanie:** Product & Digital Analytics (wpływ na produkt, hipotezy, testy użyteczności, dane przekładane na działania, prowadzenie ludzi). Praca bez presji czasu.
- **Hasło:** „Dane, którym można ufać.” / „Data you can trust.”
- **Domena:** `datawithnela.com`, kontakt: `contact@datawithnela.com` (Cloudflare Email Routing, tylko przekazywanie).
- **Budżet:** 0 zł poza domeną.

Ten projekt **nie** ma udowadniać, że Nela jest programistką. Ma pokazywać osąd: decyzje, kompromisy i dowody.

## 2. Jak pracujemy (zasady współpracy)

1. **Krytyczny architekt, nie potakiwacz.** Jeśli coś jest przestarzałe, przekombinowane albo prawnie ryzykowne, mów wprost i proponuj alternatywę.
2. **Najpierw "dlaczego", potem kod.** Przed każdą konfiguracją 2 zdania: po co i jak płyną dane.
3. **Najpierw hipoteza Neli.** Przy błędach (DNS, GTM, CMP, SQL) najpierw zapytaj, co podejrzewa, potem naprowadzaj.
4. **80/20 i małe kroki.** Praca w zamkniętych release'ach z Definition of Done. Pilnuj scope creepu: nowe narzędzie, podstrona albo kategoria zgody wchodzi tylko przez ADR.
5. **Najpierw silnik, potem szlif.** Nowy obszar techniczny przed kosmetyką wizualną.
6. **Weryfikuj fakty w sieci.** Limity darmowych planów, przepisy i API zmieniają się szybko. Nie odpowiadaj z pamięci.
7. **Język:** rozmowa po polsku. Kod, komentarze, nazwy, commity i PR-y po angielsku.
8. **Ekspert i mentor.** Każdy krok, ustawienie i komendę prowadź z wyjaśnieniem: co robimy, dlaczego tak, jakie są alternatywy i co sprawdzić po wykonaniu. Celem jest zrozumienie, nie tylko działający wynik.
9. **Repo jest wizytówką.** Jakość, dokładność i wiedza ponad tempo. Nic nie trafia na `main`, czego nie dałoby się obronić na rozmowie rekrutacyjnej.

## 2a. Workflow Git i GitHub

- Repozytorium: `NelaWieder/datawithnela` (publiczne).
- **Każda zmiana** na osobnej gałęzi (`feat/…`, `fix/…`, `docs/…`, `chore/…`) i jako pull request. Bezpośrednio na `main` nie commitujemy (jedyny wyjątek: pierwszy commit tworzący gałąź).
- **Opis PR:** Co, Dlaczego, Jak przetestowano, Co sprawdzić przy przeglądzie. Bez zbędnych ozdobników.
- **Scala Nela** po przeglądzie, metodą _squash merge_: tytuł PR w formacie Conventional Commits staje się jednym commitem na `main`, więc historia jest liniowa i czytelna.
- **Autorstwo:** autorką commitów jest Nela (adres GitHub noreply), a każdy commit pisany z pomocą Claude'a ma trailer `Co-Authored-By: Claude`. Udział AI jest jawny, zgodnie z sekcją „Jak używałam AI” na `/lab`.
- **Licencje:** kod na licencji MIT; treści (teksty CV, zdjęcia, zrzuty raportów, baner, PDF-y) wszelkie prawa zastrzeżone. Szczegóły w ADR-0000 i README.

## 3. Stack (zweryfikowany 2026-12)

| Warstwa       | Wybór                                     | Uwagi                                                                                            |
| :------------ | :---------------------------------------- | :----------------------------------------------------------------------------------------------- |
| Framework     | Astro (output: static)                    | Content Collections + Zod; zero JS poza CMP, przełącznikami, lightboxem i panelem przejrzystości |
| Style         | Tailwind CSS 4 (`@theme` w CSS)           | Tokeny kolorów jako zmienne CSS, Light i Dark                                                    |
| Hosting       | Cloudflare Workers + Static Assets        | Nie Pages (rekomendacja Cloudflare dla nowych projektów)                                         |
| API           | Ten sam Worker                            | `/api/*`, przekierowanie z `/`, dziennik agentów AI (R6) i cron retencji                         |
| Baza          | Cloudflare D1                             | Free: 100 tys. zapisów/dzień, po limicie twardy błąd do 00:00 UTC                                |
| Skrypty       | TypeScript + Playwright                   | PDF, testy QA, skaner przechowywania, test kontraktu danych. Jeden ekosystem                     |
| CI            | GitHub Actions + Dependabot               | lint, typecheck, build, testy Playwright, generowanie PDF                                        |
| Tagi          | GTM Web + GA4 (Consent Mode v2 **Basic**) | GTM ładowany dopiero po zgodzie; Advanced tylko na stagingu, ruch syntetyczny                    |
| Server-side   | sGTM na Stape Free                        | 10 tys. żądań/mies., po limicie kontener staje. Ruch QA nigdy nie trafia do sGTM produkcyjnego   |
| Behawioralne  | Mouseflow (plan Free, dane w UE)          | Osobna zgoda, twarda blokada: skrypt nie ładuje się bez tej zgody (ADR-0006)                     |
| Dane          | BigQuery Sandbox                          | Tabele wygasają po 60 dniach; wyniki zapisujemy jako agregaty w repo                             |
| Własny pomiar | Worker + D1 (R6)                          | Własna analityka tylko po zgodzie na Statystyki; dziennik agentów AI jako agregaty               |
| SEO           | Google Search Console                     | Weryfikacja TXT, sitemap, hreflang                                                               |

**Wersje:** przy inicjalizacji instalujemy najnowsze stabilne wersje (stan 2026-12: Astro 7.5, Tailwind 4.3, Playwright 1.66). Dokładne wersje przypina `package-lock.json`, aktualizacje przychodzą przez Dependabota i przechodzą CI. W tym pliku nie wpisujemy sztywnych numerów.

**Granica static vs Worker:** wszystkie strony są w 100% statyczne (Workers Static Assets, bez adaptera SSR). Kod w `worker/` obsługuje wyłącznie `/api/*`, przekierowanie z `/`, dziennik agentów AI (od R6, wtedy `run_worker_first` obejmuje wszystkie ścieżki) i cron retencji. Żadna strona nie jest renderowana na żądanie.

**Ochrona `/api/consent`:**

- walidacja body schematem Zod (znane pola, długości, wartości z listy), odrzucenie wszystkiego innego,
- sprawdzenie nagłówka `Origin` (chroni przed nadużyciem z cudzych stron w przeglądarce; nie chroni przed skryptami, dlatego są kolejne warstwy),
- darmowa reguła Cloudflare WAF Rate Limiting na ścieżkę `/api/consent` (plan Free: 1 reguła, okno 10 s, licznik per IP),
- idempotencja: unikalna para `consent_id` + `decided_at`, duplikaty ignorowane,
- Worker nie zapisuje IP ani surowego user-agenta. Może je odczytać w pamięci w trakcie obsługi żądania (np. żeby rozpoznać bota), ale do D1 trafia wyłącznie wynik klasyfikacji.

**Odrzucone (z ADR):** Cloudflare Pages, Microsoft Clarity (ADR-0006), Hotjar (jedno narzędzie behawioralne wystarczy), Matomo Cloud trial i Piwik PRO (Core zlikwidowany 02.2026; porównanie z Matomo On-Premise opisujemy z doświadczenia zawodowego), Consent Mode Advanced na produkcji, Python w pipeline'ie (dopuszczalny później do analiz), formularz kontaktowy, iframe Power BI, Supabase, Keycloak, Dynatrace, VPS.

## 4. Mapa strony i routing

| Strona                  | PL                          | EN                          |
| :---------------------- | :-------------------------- | :-------------------------- |
| CV (strona główna)      | `/pl/`                      | `/en/`                      |
| Lab: start              | `/pl/lab/`                  | `/en/lab/`                  |
| Lab: zgoda i prywatność | `/pl/lab/zgoda/`            | `/en/lab/consent/`          |
| Lab: pomiar i dane      | `/pl/lab/pomiar/`           | `/en/lab/measurement/`      |
| Lab: UX i badania       | `/pl/lab/ux/`               | `/en/lab/ux/`               |
| Lab: praca z AI         | `/pl/lab/ai/`               | `/en/lab/ai/`               |
| Polityka prywatności    | `/pl/polityka-prywatnosci/` | `/en/privacy-policy/`       |
| PDF                     | `/cv/Nela_Wieder_CV_PL.pdf` | `/cv/Nela_Wieder_CV_EN.pdf` |
| 404                     | `/404.html` (dwujęzyczna)   |                             |

- **Lab to strona startowa i cztery tematy, nie więcej** (ADR-0016). Każdy temat odpowiada na jedno pytanie. Nowa treść dołącza do istniejącego tematu, a ADR wskazuje swój temat polem `topic`. Nowy temat wymaga ADR. Listę adresów trzyma `routes` w `src/i18n/ui.ts`.
- **`/`** przekierowuje 302 (z `Vary: Accept-Language`) na `/pl/`, gdy przeglądarka preferuje polski, w każdym innym przypadku na `/en/`. Bez geolokalizacji po IP.
- Przełącznik języka prowadzi do **odpowiednika tej samej strony**, nie do strony głównej.
- Każda strona ma `hreflang` pl, en i `x-default` (wskazuje `/`), kanoniczny URL i sitemapę (`@astrojs/sitemap`).

## 5. Architektura „anty-śmierć” i docs-as-code

Zasada: **dokumentacja nie może kłamać, bo jest tym samym plikiem co konfiguracja.**

```
src/
  content.config.ts     # schematy Zod wszystkich kolekcji (walidacja przy każdym buildzie)
  content/              # treści CV w YAML: jeden plik na kolekcję, w każdym wpisie pola pl i en obok siebie
    profile.yaml  experience.yaml  projects.yaml  education.yaml  certificates.yaml  recommendations.yaml
  data/
    tracking-plan.ts    # kontrakt danych: zdarzenia, parametry, typy, opis biznesowy
    vendors.ts          # rejestr dostawców i WSZYSTKICH zapisów w urządzeniu (cookies, localStorage, sessionStorage)
    consent-config.ts   # kategorie, wersja polityki, tekst banera (hash wersjonuje zgodę)
  assets/               # zdjęcie, zrzuty raportu Power BI (optymalizowane przez astro:assets)
  lib/track.ts          # jedyna droga do dataLayer, typowana z tracking-plan.ts
docs/adr/{pl,en}/       # Architecture Decision Records (Markdown); Astro wczytuje je loaderem glob i renderuje na /lab
worker/                 # /api/*, przekierowanie z /, cron retencji
tests/                  # Playwright: QA, kontrakt danych, skaner przechowywania, PDF
```

- **Treści PL/EN obok siebie** w jednym wpisie. Schemat Zod **wywala build**, gdy brakuje tłumaczenia albo pojawia się nieoczekiwany klucz. Treści są w YAML, a nie w TypeScripcie, żeby dało się je czytać i edytować bez znajomości kodu.
- **`vendors.ts` dokumentuje każdy zapis i odczyt w urządzeniu końcowym** (art. 399 PKE i art. 5(3) ePrivacy obejmują nie tylko cookies): nazwa klucza, typ (cookie / localStorage / sessionStorage), dostawca, kategoria, cel, czas przechowywania, kiedy powstaje.
- **`/lab`, polityka prywatności, tabela przechowywania i baner** renderują się z `vendors.ts`, `consent-config.ts`, `tracking-plan.ts` i ADR-ów. Nic nie jest przepisywane ręcznie.
- **Strażnicy w CI:**
  - zdarzenie w `dataLayer` spoza `tracking-plan.ts` = test czerwony,
  - cookie, klucz `localStorage`/`sessionStorage` albo żądanie do domeny spoza `vendors.ts` = test czerwony,
  - przed zgodą: zero zapisów poza kategorią _Niezbędne_ i zero żądań do domen analitycznych, w przeciwnym razie test czerwony,
  - osadzona treść innej firmy (ramka, film, mapa, widżet, zdalna czcionka, `preconnect`) na którejkolwiek stronie, także jeszcze niezaładowana = test czerwony (ADR-0017).
- **Każda zmiana architektury** = aktualizacja odpowiedniego pliku danych + nowy lub zaktualizowany ADR w tym samym commicie.

**Format ADR:** Kontekst, Decyzja, Rozważane alternatywy, Konsekwencje i kompromisy, Jak to sprawdzamy (test lub dowód). Każdy ADR w PL i EN, z jednozdaniowym podsumowaniem dla osoby nietechnicznej na górze.

**ADR-0000** (licencje kodu i treści) jest techniczny i nie jest wyróżniany na `/lab`.

**Pierwsze ADR-y na `/lab` (w tej kolejności, wyróżnione):**

1. **ADR-0001: Nagrania sesji oddzielone od statystyk.** Większość wdrożeń wrzuca nagrania sesji do jednego worka ze statystykami. Rozdzielamy je według realnego poziomu ingerencji w prywatność (Privacy by Design, art. 25 RODO). Pierwotnie uwzględniał pułapkę Clarity (czyta `analytics_storage` z Google Consent Mode); narzędziem jest dziś Mouseflow (ADR-0006). Dowód: test Playwright „zgoda tylko na Statystyki = zero żądań do Mouseflow”.
2. **ADR-0002: Consent Mode Basic na produkcji, Advanced tylko na stagingu.**
3. **ADR-0003: Dowód zgody bez IP i user-agenta (pseudonimowy `consent_id`, fail-open).**
4. **ADR-0004: Strona-CV wystartowała bez analityki (R1), pomiar dodawany warstwami.**

## 6. Prywatność i zgody

- **Podstawa prawna:** art. 399 Prawa komunikacji elektronicznej (PL, od 10.11.2024), art. 5(3) ePrivacy, RODO (art. 7 ust. 1: obowiązek wykazania zgody), wytyczne EDPB 2/2023. Śledź Digital Omnibus (Rada: stanowisko 21.10.2026, wejście nie wcześniej niż 2027).
- **Zasada nadrzędna: przejrzystość.** Każde narzędzie o innym stopniu ingerencji ma osobną, zrozumiałą zgodę.
- **Kategorie:**
  1. _Niezbędne_ (zawsze aktywne): zapis decyzji o zgodzie, `consent_id`, ręcznie wybrany motyw na czas wizyty (`sessionStorage`; domyślnie motyw z `prefers-color-scheme` bez żadnego zapisu), cookies bezpieczeństwa Cloudflare, jeśli wystąpią.
     1a. _Preferencje_: zapamiętanie ręcznie wybranego motywu między wizytami (`localStorage`). ADR-0008.
  2. _Statystyki_ (GA4 przez GTM i sGTM oraz własna analityka w D1): steruje `analytics_storage`.
  3. _Nagrania sesji i mapy ciepła_ (Mouseflow): osobna zgoda, bo nagrywanie zachowania jest bardziej inwazyjne niż statystyki.

  Brak kategorii marketingowej. `ad_storage`, `ad_user_data`, `ad_personalization` na stałe `denied`.

- **Nagrania sesji (Mouseflow):** skrypt ładujemy wyłącznie po zgodzie z kategorii 3 (twarda blokada); zgoda na Statystyki **nie może** go uruchomić. Wycofanie zgody kończy nagranie i usuwa cookies `mf_*`. Mouseflow działa jako podmiot przetwarzający (umowa powierzenia), dane w UE, retencja 1 miesiąc. Microsoft Clarity odrzucona (ADR-0006): warunki czynią Microsoft niezależnym administratorem z prawem do profili reklamowych.
- **Baner:** nieblokujący; na komputerze niski pasek na dole strony (tekst po lewej, przyciski po prawej), na telefonie karta przy dolnej krawędzi. Treść jasna, krótka i profesjonalna; szczegóły (np. ustawienia przeglądarki) w polityce. Dwie zakładki: „Zgoda” (krótki opis, przyciski „Odrzuć wszystkie”, „Dostosuj”, „Akceptuj wszystkie”) i „Szczegóły” (przełączniki per kategoria z jednozdaniowym opisem, link do polityki, „Zapisz wybór”). Wszystkie przyciski tej samej wielkości i wyglądu. Link „Ustawienia prywatności” w stopce; wycofanie zgody tak łatwe jak jej udzielenie. GTM ładuje się **dopiero po zgodzie** na Statystyki (przed zgodą zero zapytań do domen Google), od razu z zapisanym stanem zgody.
- **Dowód zgody (art. 7 ust. 1 RODO):** wiersz w D1 na każdą decyzję (także odmowę):
  `consent_id` (losowy UUID, przechowywany też w przeglądarce użytkownika), `decided_at` (UTC, zegar przeglądarki), `received_at` (UTC, zegar serwera), `policy_version`, `banner_hash` (dokładny tekst każdej wersji w `docs/consent-banners/`), `site_version` (commit kodu banera), `method` (accept_all/reject_all/save_settings), `statistics` (granted/denied), `recordings` (granted/denied), `lang`, `action` (first_choice/update/withdraw). Zakres zgodny z wytycznymi EDPB 05/2020 (pkt 108) i rekomendacją CNIL.
  Bez IP, bez user-agenta, bez fingerprintu. `consent_id` to dane pseudonimowe: opisane w polityce, retencja 3 lata od decyzji (okres przedawnienia roszczeń, zgodnie z wytycznymi DSK), także po wycofaniu zgody, usuwane cronem. Podstawa: art. 6 ust. 1 lit. c w zw. z art. 7 ust. 1 RODO. Użytkownik widzi swój `consent_id` w ustawieniach prywatności, żeby móc się na niego powołać.
- **Fail-open dla użytkownika, fail-closed dla danych:** jeśli `/api/consent` zwróci błąd, przekroczy czas albo D1 osiągnie dzienny limit, baner **nigdy nie blokuje strony**. Wybór zapisuje się lokalnie i natychmiast aktualizuje Consent Mode oraz blokady. Wpis dowodowy dostaje lokalny znacznik `pending` i jedna ponowna próba następuje przy kolejnej odsłonie. Odmowa zawsze działa natychmiast, niezależnie od API. Luka dowodowa przy awarii jest znanym, opisanym w ADR ryzykiem.
- **Ponowne pytanie o zgodę:** po 6 miesiącach (dobra praktyka CNIL; dotyczy też odmowy) albo po zmianie wersji głównej `policy_version`.
- **Cloudflare:** wyłączone wstrzykiwanie skryptów (Email Obfuscation, Rocket Loader, automatyczne Web Analytics); każde cookie Cloudflare (np. `__cf_bm`) musi być w `vendors.ts`.
- **Fonty hostowane lokalnie.** Zero zasobów z CDN stron trzecich bez wpisu w `vendors.ts`.
- **Zero osadzonych treści innych firm** (ADR-0017): bez filmów, map, widżetów i ramek, zamiast nich własny plik, zrzut albo zwykły link. Tryb „nocookie” nie jest wyjątkiem. Pilnują tego testy i nagłówek CSP (`frame-src 'none'`, `media-src 'self'`). Wyjątek wymaga ADR, zgody Neli, wpisu w `vendors.ts` i ładowania dopiero po zgodzie odwiedzającego. Po każdej publikacji kontenera GTM: ręczne sprawdzenie połączeń (`docs/gtm-setup.md`).

## 7. Pomiar

- Nazwy zdarzeń: `snake_case`, rekomendowane zdarzenia GA4 tam, gdzie istnieją; bez dublowania Enhanced Measurement (`file_download`, outbound `click`, `scroll`).
- Zdarzenia własne (szkic, finalnie w `tracking-plan.ts`): `select_content` (rozwijane sekcje, galeria), `contact_email_copy`, `ui_preference_change` (`preference_type`: theme/language).
- `consent_update` to trigger w `dataLayer`, **nie** metryka. Wskaźnik akceptacji liczymy wyłącznie z D1 (GA4 w trybie Basic nie widzi odmów).
- Wspólne parametry: `page_language`, `theme_mode`.
- Ruch testowy oznaczony i odfiltrowany w kontenerze Web, zanim dotrze do sGTM.
- **sGTM (pierwszy server-side Neli):** przekierowanie GA4 na subdomenę, potem transformacje: pełna redakcja IP, usuwanie parametrów URL spoza listy dozwolonych, egzekwowanie zgody po stronie serwera (odrzucenie hitu bez `analytics_storage=granted`). Wzorce dla Meta/Google Ads tylko opisane na `/lab`, nie wdrażane.
- **Uczciwość statystyczna:** przy tym ruchu nie robimy testów A/B i piszemy wprost dlaczego.
- **Własna analityka (R6):** pierwszopartyjny zapis zdarzeń do D1 przez `/api/*`, **tylko po zgodzie na Statystyki**, z tym samym kontraktem danych co GA4 (`tracking-plan.ts`). Na `/lab` porównanie z GA4: rozbieżności i jakość danych.
- **Dziennik agentów AI (R6):** Worker rozpoznaje w pamięci znane boty i agentów AI po user-agencie. Ruch ludzki jest odrzucany w locie, bez żadnego zapisu. Dla botów do D1 trafiają tylko agregaty: dzień, rodzina bota (np. `GPTBot`), ścieżka **bez query stringa**. Bez IP i surowego user-agenta. Uzupełnieniem jest Cloudflare AI Crawl Control (Free).
- **Atrybucja (R5):** modele last click, pozycyjny i Markov w SQL/Pythonie na publicznym zbiorze GA4 sample e-commerce w BigQuery, bo ruch strony nie daje mocy statystycznej.

## 7a. SEO (wymaganie docelowe)

SEO jest pełnoprawnym celem projektu i obszarem nauki Neli, nie dodatkiem. Każda zmiana strony sprawdza, czy nie pogarsza widoczności.

- Techniczne: semantyczny HTML, unikalne `title` i `meta description` per strona i język, `hreflang` i kanoniczne URL-e, sitemapa, `robots.txt`, szybkie ładowanie (Core Web Vitals, Lighthouse SEO 100).
- Dane strukturalne JSON-LD (`Person`, `WebSite`, `ProfilePage`) generowane z tych samych danych co treść, walidowane w CI.
- Udostępnianie: Open Graph i karta X/LinkedIn z obrazem podglądu.
- Pomiar: Google Search Console (zapytania, indeksowanie); wnioski opisane na `/lab`.
- Privacy first: nic z SEO nie dodaje zapisów w urządzeniu ani zasobów stron trzecich bez wpisu w `vendors.ts`.

## 8. Treści i copywriting

- **Narracja:** Problem lub pytanie, jak spięła ludzi i architekturę, efekt. Nie lista narzędzi.
- **Hero:** profesjonalne zdjęcie Neli (`src/assets/`, AVIF/WebP przez `astro:assets`, opisowy `alt`), imię i nazwisko, pozycjonowanie Product & Digital Analytics, privacy-first measurement, lokalizacja Gdańsk / Remote, języki PL native / EN B2. AI pokazujemy w treści (Nawigator AI, sekcja „Jak używałam AI” na `/lab`), nie w nagłówku.
- **Sekcje CV:** O mnie, 3 wybrane projekty, Doświadczenie (COI pełne; iProspect, dryg.pl, Yetiz skrócone z rozwijaniem), Wykształcenie, Certyfikaty (4 główne + rozwijana pełna lista), Rekomendacje (3 widoczne + rozwijane pozostałe).
- **Projekty:** (1) privacy-first pomiar w skali sektora publicznego (COI, ogólnie), (2) analityka produktowa w startupie (dryg.pl: testy użyteczności, persony, retencja), (3) Power BI i data storytelling: raport „Wielkie Odwrócenie: Losy Rwandy i Madagaskaru” z **galerią zrzutów ekranu** (lightbox na natywnym `<dialog>`, bez iframe'a Microsoftu, który ładowałby stronę trzecią). Automatyzacja audytów cookies w Pythonie zostaje w opisie COI.
- **Wersja EN:** pisze Claude na poziomie C1, naturalnym językiem branżowym (nie kalka z polskiego). Nela recenzuje.
- **NDA:** z COI tylko ogólniki (skala, liczba serwisów, rodzaj problemów). Żadnych nazw wewnętrznych, liczb operacyjnych ani zrzutów.
- **Rekomendacje:** dosłowne fragmenty (`[…]` oznacza pominięcie, `[tekst]` dopowiedzenie redakcyjne), **bez imion, nazwisk, stanowisk i nazw firm**, tylko ogólna relacja (np. „przełożony”, „współpraca w zespole”); podpis cytatu prowadzi do sekcji rekomendacji na LinkedIn. Polityka prywatności opisuje to przetwarzanie (art. 14 RODO). Wersja EN to tłumaczenie i strona to oznacza. Bez zdjęć osób trzecich. Na tym etapie autorzy nie są informowani. W pierwszej trójce: prowadzący studia BI (ALK), przełożony produktowy z dryg.pl i współpracowniczka z historią 33 pomysłów.
- **Pomijamy:** studia „Gen AI w praktyce” (nieukończone), telefon, adres, datę urodzenia.
- **Zero AI slopu:** bez pustych superlatyw, bez „passionate”, „leverage”, „cutting-edge”, bez emoji w treściach.

## 9. CV do pobrania (PDF)

- **Osobny dokument A4, nie wydruk strony** (ADR-0015): `src/cv/document.astro` składa go z tych samych plików `src/content/`, a Playwright drukuje w CI z opcjami `tagged` i `outline`. Zawsze jasny, prawdziwy tekst, typowe nagłówki, statyczne fonty.
- **Maksymalnie 2 strony A4.** Test w CI liczy strony i jest czerwony przy 3+.
- **Wersja bazowa pokazuje najważniejsze:** wszystkie role z 2–5 punktami, projekty, kompetencje, „Jak pracuję”, wykształcenie, **sześć najważniejszych certyfikatów** z odnośnikiem do pełnej listy na stronie, języki, zainteresowania. Tekst ma co najmniej 10 pt. Pełne opisy zostają na stronie, a krótsze wersje tych samych faktów to pola `short` i `printSummary`. Wybór i kolejność: `src/content/cv/base.yaml`.
- **Wersje pod oferty** powstają w `cv-private/` (poza Gitem) przez wybór i kolejność istniejących faktów, `npm run pdf -- <nazwa>`. Instrukcja: `docs/cv-documents.md`. Telefon i klauzula zgody tylko tam i tylko na potrzeby konkretnej oferty.
- **Nie trafia do PDF:** galeria zrzutów i rekomendacje, poza jednym dosłownym cytatem w „Jak pracuję”.
- **Jedna kolumna i żadnych obrazów** (bez zdjęcia i logo) w obu językach: część systemów rekrutacyjnych nie odczytuje CV z grafiką. Zdjęcie tylko w wersji pod ofertę, która o nie prosi.

## 10. Design

Editorial minimalism z banera „Dane, którym można ufać.”:

- Light: tło `#F7F6F2`, akcent `#2D5A4C`. Dark: tło `#0F1715`, akcent `#7FB09C`.
- Szeryf (nagłówki) + sans-serif (tekst), hostowane lokalnie.
- Dark Mode bez migotania przy ładowaniu. Druk zawsze jasny.
- WCAG 2.2 AA (kontrast sprawdzany w CI), pełna obsługa klawiatury, `prefers-reduced-motion`.

## 11. Standardy kodu i repozytorium (repo publiczne od Release 1)

- TypeScript `strict`, ESLint + Prettier, `astro check` w CI. Zero `any` bez komentarza z uzasadnieniem.
- Komponenty małe, nazwy opisowe, zero martwego kodu i zakomentowanych bloków.
- **Commity:** Conventional Commits po angielsku (`feat(cmp): add consent log endpoint`), jeden logiczny krok na commit, treść mówi _dlaczego_.
- Żadnych sekretów w repo (`.dev.vars`, `wrangler secret`). ID kontenerów GTM i GA4 są publiczne z natury.
- **Migracje D1 tylko dodają** (tabele, kolumny z wartością domyślną, indeksy), żeby wycofanie wdrożenia było zawsze bezpieczne: poprzednia wersja kodu działa na nowym schemacie. Usunięcie lub zmiana nazwy to osobny, późniejszy krok z komentarzem `-- contract:` (wzorzec _expand and contract_). Pilnuje tego `tests/migrations.test.ts`, procedura wycofania jest w `docs/operations.md`.
- Każdy release kończy się przeglądem kodu przed upublicznieniem.
- README po angielsku: co to jest, architektura w 1 diagramie, jak uruchomić, link do `/lab`.

## 12. Plan release'ów

| Release | Zakres                                                                                     | Definition of Done                                                                                          |
| :------ | :----------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| **R0**  | Domena (Cloudflare Registrar), DNS, Email Routing, GSC, repo                               | Domena działa z HTTPS, mail z zewnątrz dochodzi, GSC zweryfikowane                                          |
| **R1**  | Strona-CV PL/EN ze zdjęciem i galerią, Light/Dark, routing, auto-PDF, **zero analityki**   | CV live, PDF-y z CI (≤ 2 strony), Lighthouse ≥ 95, w urządzeniu tylko motyw po przełączeniu, repo publiczne |
| **R2**  | CMP + `/api/consent` + D1 + GTM Web + GA4 Basic + kontrakt danych + panel przejrzystości   | Testy CI zielone, zgody w D1, fail-open przetestowany, zdarzenia w DebugView                                |
| **R3**  | Mouseflow z osobną zgodą i twardą blokadą                                                  | Test potwierdza brak Mouseflow przy zgodzie tylko na Statystyki                                             |
| **R4**  | sGTM (Stape) + transformacje + staging z eksperymentem Advanced vs Basic                   | Hity idą przez subdomenę, IP zredagowane, ADR z wnioskami                                                   |
| **R5**  | BigQuery (SQL), „consent gap”, atrybucja, finalna polityka, pełny `/lab`, post na LinkedIn | Min. 4 kwerendy w repo, modele atrybucji z opisem, `/lab` kompletny w PL i EN                               |
| **R6**  | Własna analityka w D1 (po zgodzie) + dziennik agentów AI                                   | Test: brak zapisu bez zgody i dla ruchu ludzkiego; porównanie z GA4 na `/lab`; ADR                          |

## 13. Czego nie robić

- Nie dodawać narzędzi, podstron, kategorii zgód ani tagów reklamowych bez ADR i zgody Neli.
- Nie ładować niczego analitycznego ani behawioralnego przed właściwą zgodą.
- Nie blokować strony, gdy zapis zgody na serwerze się nie uda.
- Nie edytować ręcznie tabeli przechowywania, polityki ani `/lab`, jeśli dane pochodzą z plików konfiguracyjnych.
- Nie publikować niczego objętego NDA.
- Nie commitować na `main` bez przejścia CI.

## Historia zmian

- **1.17 (2026-12-31):** zero osadzonych treści innych firm, pilnowane testem każdej strony i nagłówkiem CSP (ADR-0017).
- **1.16 (2026-12-27):** Lab podzielony na stronę startową i cztery tematy zamiast jednej strony (ADR-0016).
- **1.15 (2026-12-27):** lżejsze CV do pobrania: 2–5 punktów na rolę, sześć najważniejszych certyfikatów, tekst co najmniej 10 pt (ADR-0015).
- **1.14 (2026-12-27):** CV do pobrania jako osobny, kompletny dokument ze wszystkimi certyfikatami i wersjami pod oferty, w jednej kolumnie i bez obrazów (ADR-0015).
- **1.13 (2026-12-20):** migracje D1 tylko dodają (bezpieczne wycofanie wdrożenia), procedura wycofania w `docs/operations.md`.
- **1.12 (2026-12-19):** nagrania sesji w Mouseflow zamiast Microsoft Clarity (ADR-0006), R3 zaktualizowany.
- **1.11 (2026-12-19):** kategoria Preferencje: motyw między wizytami tylko po zgodzie, na czas wizyty bez zgody (ADR-0008).
- **1.10 (2026-12-19):** SEO jako wymaganie docelowe (sekcja 7a).
- **1.9 (2026-12-19):** baner na komputerze jako pasek na dole strony zamiast karty w rogu; dwie zakładki (Zgoda, Szczegóły) i krótsza treść.
- **1.8 (2026-12-19):** po weryfikacji wymagań: ważność zgody i odmowy 6 miesięcy zamiast 12, retencja dowodu zgody 3 lata zamiast 14 miesięcy.
- **1.7 (2026-12-18):** pełny zakres dowodu zgody (czas serwera, przycisk, wersja kodu, archiwum tekstów banera); retencja dowodów 14 miesięcy zamiast 13.
- **1.6 (2026-12-18):** rekomendacje tylko z ogólną relacją i linkiem do LinkedIn; korespondencja usuwana automatycznie po 3 latach (skrypt w `ops/gmail-retention/`).
- **1.5 (2026-12-15):** GTM ładowany dopiero po zgodzie; R6: własna analityka (tylko po zgodzie) i dziennik agentów AI (ruch ludzki odrzucany w pamięci, bez IP, surowego UA i query stringów); atrybucja w R5 na publicznym zbiorze danych.
- **1.4 (2026-12-15):** Kompetencje trafiają do PDF (słowa kluczowe dla systemów ATS).
- **1.3 (2026-12-14):** treści CV w YAML (`src/content/*.yaml`) ze ścisłym schematem; rekomendacje bez nazwisk, tylko z rolami, jako dosłowne fragmenty.
- **1.2 (2026-12-13):** zasada eksperta i mentora, workflow Git i GitHub, autorstwo commitów, licencje; usunięte sformułowania zbyt osobiste jak na publiczne repo.
- **1.1 (2026-12-13):** format ADR i lista pierwszych ADR-ów, ADR-0001 o oddzieleniu nagrań sesji od statystyk.
- **1.0 (2026-12-13):** osobna zgoda na Clarity; mapa strony i przekierowanie z `/`; `vendors.ts` obejmuje localStorage/sessionStorage; fail-open i ochrona `/api/consent`; zdjęcie i galeria Power BI w treści; zasady PDF; wersje „najnowsze stabilne” i granica static vs Worker.
- **0.1 (2026-12-13):** pierwszy szkic po audycie.
