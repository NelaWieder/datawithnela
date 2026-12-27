---
title: 'Case study: zgoda na cookies na tej stronie'
summary: 'Jak zbudowałam baner zgody, który daje realny wybór, niczego nie ładuje przed decyzją i pozwala wykazać każdą zgodę bez zapisywania adresu IP i danych o przeglądarce.'
brief:
  - label: 'Pytanie'
    text: 'Jak sprawdzić, co jest przydatne na stronie-CV, i zostawić odwiedzającym realny wybór?'
  - label: 'Decyzja'
    text: 'Własny baner w kodzie strony. Przed zgodą nic opcjonalnego się nie ładuje, a odmowa jest tak samo łatwa jak zgoda.'
  - label: 'Dowód'
    text: 'Każda decyzja to wiersz w bazie w UE, bez adresu IP i user-agenta. Testy sprawdzają cały mechanizm przy każdej zmianie.'
---

# Case study: zgoda na cookies na tej stronie

## Pytanie i założenia

Na stronie-CV chciałam wiedzieć, które sekcje są przydatne dla czytających. Pytanie brzmiało: jak to zmierzyć tak, żeby każdy odwiedzający miał realny wybór, a ja mogła w każdej chwili wykazać, na co się zgodził?

Gotowe platformy zgód (CMP) rozwiązują to dobrze dla dużych serwisów, ale dokładają własny skrypt, własne cookies i własnego dostawcę danych. Na stronie, która ma pokazywać pomiar privacy-first, zbudowałam więc baner w kodzie strony, z pięcioma zasadami:

1. Przed decyzją strona nie zapisuje niczego w przeglądarce i nie łączy się z żadną usługą analityczną. Google Tag Manager nie jest nawet pobierany.
2. Odmowa jest tak samo łatwa jak zgoda: ten sam przycisk, w tym samym miejscu, w tym samym wyglądzie.
3. Każde narzędzie o innym stopniu ingerencji ma osobną zgodę. Dziś są trzy kategorie do wyboru: Preferencje (zapamiętanie motywu między wizytami), Statystyki (Google Analytics 4 i własne dzienne liczniki zdarzeń) oraz Nagrania sesji i mapy ciepła (Mouseflow).
4. Dowód zgody nie mówi, kim jest odwiedzający: bez adresu IP, bez user-agenta, bez fingerprintu. Jest w nim tylko losowy identyfikator, czyli dane pseudonimowe.
5. Awaria zapisu dowodu nigdy nie blokuje strony ani wyboru odwiedzającego.

## Jak to działa

1. **Pierwsza wizyta.** Na komputerze u dołu strony pojawia się niski pasek, na telefonie karta przy dolnej krawędzi. Zakładka „Zgoda” zawiera krótki opis celu, dwa równe przyciski „Odrzuć wszystkie” i „Akceptuj wszystkie” oraz „Dostosuj”. Baner nie blokuje przewijania ani klikania. Dopóki nic nie wybierzesz, nic się nie włącza.
2. **Ustawienia.** Zakładka „Szczegóły” pokazuje każdą kategorię z jednym zdaniem opisu: kto dostaje dane (Google albo Mouseflow jako podmiot przetwarzający), jakie pliki cookie powstają i na jak długo. Przełączniki są domyślnie wyłączone. Link prowadzi do polityki prywatności z tabelą wszystkich zapisów w urządzeniu i informacją o ustawieniach przeglądarki.
3. **Decyzja działa od razu, lokalnie.** Przeglądarka zapisuje wybór i losowy identyfikator decyzji (`consent_id`). Przy zgodzie strona dopiero teraz pobiera GTM, od razu z zapisanym stanem zgody i z wyłączonymi na stałe sygnałami reklamowymi (Consent Mode v2 w trybie Basic).
4. **Dowód trafia na serwer.** Równolegle przeglądarka wysyła jeden rekord do mojego API na Cloudflare. Serwer sprawdza go ścisłym schematem, dopisuje swój czas odbioru i zapisuje w bazie D1 przechowywanej w UE.
5. **Gdy zapis się nie uda.** Wybór i tak działa. Rekord dostaje lokalny znacznik „oczekuje” i przeglądarka ponawia wysyłkę raz, przy następnej odsłonie.
6. **Zmiana albo wycofanie.** Link „Ustawienia prywatności” w stopce każdej strony otwiera ten sam panel. Wycofanie zgody usuwa cookies Google Analytics i Mouseflow, kończy nagrywanie, a kolejna strona już nie pobiera GTM. Każda zmiana to nowy rekord dowodowy z tym samym `consent_id`.
7. **Ponowne pytanie.** Po 6 miesiącach (dobra praktyka francuskiego organu CNIL, dotyczy też odmowy) albo gdy zmieni się to, co przetwarzam (nowa wersja główna polityki), strona pyta od nowa.

## Dowód zgody

Art. 7 ust. 1 RODO każe administratorowi wykazać, że zgoda została udzielona. Wytyczne EDPB 05/2020 (pkt 108) mówią, że nie wystarczy wskazać na poprawną konfigurację strony: trzeba umieć pokazać, kiedy, jak i na podstawie jakich informacji ktoś zdecydował. Każda decyzja, także odmowa, to jeden wiersz w bazie:

| Pole                                      | Co odpowiada                                                                                                            |
| :---------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| `consent_id`                              | Która decyzja: losowy identyfikator, który odwiedzający widzi w ustawieniach i może podać, żeby się na nią powołać      |
| `decided_at`, `received_at`               | Kiedy: czas z przeglądarki i czas serwera, którego odwiedzający nie może ustawić                                        |
| `policy_version`, `banner_hash`           | Co widział: wersja polityki i odcisk tekstu banera; pełny tekst każdej wersji leży w publicznym archiwum w repozytorium |
| `site_version`                            | Jaki kod: commit, z którego zbudowano baner, publiczny i opatrzony datą                                                 |
| `method`                                  | Jak zdecydował: „Akceptuj wszystkie”, „Odrzuć wszystkie” albo zapis ustawień                                            |
| `preferences`, `statistics`, `recordings` | Co wybrał, osobno dla każdej kategorii                                                                                  |
| `lang`, `action`                          | W jakim języku i czy to pierwszy wybór, zmiana czy wycofanie                                                            |

**Czego celowo nie zapisuję.** Adresu IP, user-agenta, kraju ani niczego, co pozwala rozpoznać urządzenie. Dowód nie musi identyfikować osoby: wystarczy, że osoba, która się na niego powołuje, poda swój `consent_id`. Test w CI sprawdza, że w tabeli nie pojawi się kolumna o nazwie sugerującej takie dane.

**Zapis tylko przez dopisywanie.** Rekordów się nie edytuje. Zmiana decyzji to nowy wiersz, a powtórzona wysyłka tej samej decyzji jest ignorowana.

**Podstawa i retencja.** Przechowuję dowód na podstawie art. 6 ust. 1 lit. c w związku z art. 7 ust. 1 RODO, tak jak wskazują niemieckie organy nadzorcze (DSK), a nie na podstawie samej zgody. Zostaje także po wycofaniu zgody, przez 3 lata od decyzji, czyli tak długo, jak można dochodzić roszczeń związanych ze zgodą. Potem codzienne zadanie w Workerze go usuwa.

## Decyzje i kompromisy

| Decyzja                                      | Odrzucona alternatywa                         | Dlaczego                                                                                                            | Koszt, który przyjmuję                                                                                   |
| :------------------------------------------- | :-------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------- |
| Własny baner w kodzie strony                 | Gotowa platforma zgód (CMP)                   | Bez dodatkowego dostawcy, skryptu i cookies; tekst banera i logika są publiczne i testowane                         | Utrzymanie i zgodność z prawem są po mojej stronie                                                       |
| Consent Mode Basic: GTM dopiero po zgodzie   | Consent Mode Advanced                         | Advanced wysyła do Google pingi bez cookies jeszcze przed decyzją, a to też jest dostęp do urządzenia (EDPB 2/2023) | Brak modelowania konwersji; GA4 nie widzi osób, które odmówiły. Wskaźnik akceptacji liczę z własnej bazy |
| Dowód bez IP i user-agenta                   | IP skrócone albo zahaszowane, jak w wielu CMP | Dowód nie wymaga identyfikacji osoby (EDPB 05/2020 pkt 106)                                                         | Nie powiążę decyzji z osobą, jeśli ta nie poda swojego `consent_id`                                      |
| Fail-open dla odwiedzającego                 | Blokada strony do czasu zapisu dowodu         | Awaria mojego API nie może karać odwiedzającego ani wymuszać zgody                                                  | Przy awarii może zabraknąć rekordu dowodowego; jedna ponowna próba zmniejsza tę lukę                     |
| Brak podpisu kryptograficznego rekordów      | Podpis HMAC albo łańcuch hashy                | Bazę i kod kontroluje ta sama osoba, a niezmienność kodu zapewnia publiczna historia w GitHubie                     | Rekord w bazie można teoretycznie zmienić; uczciwie to opisuję                                           |
| Nagrania sesji osobno, nie Microsoft Clarity | Clarity w tej samej zgodzie co statystyki     | Warunki Clarity czynią Microsoft niezależnym administratorem, który może użyć danych do profili reklamowych         | Trzecia kategoria w banerze; wybrałam Mouseflow, który działa jako podmiot przetwarzający z danymi w UE  |
| Brak kategorii marketingowej                 | Rezerwowa kategoria „na przyszłość”           | Przełącznik dla narzędzia, którego nie ma, nie byłby uczciwy                                                        | Każde nowe narzędzie wymaga nowej wersji polityki i ponownego pytania                                    |

## Jak to sprawdzam

Każda zmiana w repozytorium przechodzi automatyczne testy, zanim trafi na stronę:

- **Przed decyzją nic się nie dzieje.** Przeglądarka testowa otwiera każdą stronę i sprawdza, że nie powstało żadne cookie ani wpis w pamięci przeglądarki i że nie było żadnego połączenia poza moją domeną.
- **Wszystko jest opisane.** Każde cookie, klucz w pamięci przeglądarki i domena, z którą strona się łączy, musi być w rejestrze, z którego generuje się polityka prywatności. Inaczej test jest czerwony i zmiany nie da się opublikować.
- **Przyciski są równe.** Test mierzy „Akceptuj” i „Odrzuć” na telefonie, tablecie i komputerze: ta sama szerokość, wysokość i kolory.
- **Odmowa nie ładuje Google.** Po odmowie nie ma żądania do GTM; po zgodzie pierwsze polecenie w `dataLayer` to stan zgody z wyłączonymi sygnałami reklamowymi.
- **Awaria API.** Test symuluje błąd serwera i sprawdza, że wybór działa, rekord czeka i jest ponowiony dokładnie raz.
- **Nagrania tylko za osobną zgodą.** Zgoda wyłącznie na Statystyki nie wysyła ani jednego żądania do Mouseflow. Po zgodzie na nagrania skrypt się ładuje, a po jej wycofaniu przestaje nagrywać.
- **Wycofanie.** Po wycofaniu cookies `_ga` znikają, a fokus wraca tam, skąd otwarto ustawienia.
- **Kontrakt danych.** Kolumny w bazie muszą dokładnie odpowiadać polom, które przyjmuje API, a żadna nie może wyglądać na IP czy user-agenta.
- **Dostępność.** Obie warstwy banera przechodzą automatyczny audyt WCAG.

Ręcznie sprawdzam w trybie podglądu GTM i w GA4 DebugView, że przed zgodą nic nie dociera do Google, a po zgodzie dochodzą tylko zdarzenia z planu pomiaru. Po publikacji ten sam test przechowywania uruchamiam na żywej stronie, żeby wyłapać to, co mógłby dodać hosting.

## Co dalej

- **Digital Omnibus.** UE pracuje nad zmianą zasad dotyczących cookies. Rada przyjęła stanowisko 21.10.2026 (m.in. zwolnienie dla zagregowanego pomiaru odbiorców i zakaz ponownego pytania przez 4 miesiące po odmowie), Parlament jeszcze nie. Do czasu wejścia zmian w życie baner działa według obecnych przepisów, a rejestr danych pozwoli szybko dostosować kategorie.
