---
title: 'Case study: zgoda na cookies na tej stronie'
summary: 'Zamiast gotowej platformy zgód zbudowałam własny baner. Opisuję, jak działa, co zapisuje jako dowód i jakie koszty przyjęłam.'
brief:
  - label: 'Pytanie'
    text: 'Jak sprawdzić, co jest przydatne na stronie-CV, i zostawić odwiedzającym realny wybór?'
  - label: 'Decyzja'
    text: 'Własny baner w kodzie strony. Odmowa jest tak samo łatwa jak zgoda.'
  - label: 'Dowód'
    text: 'Testy sprawdzają cały mechanizm przy każdej zmianie, a każda decyzja, także odmowa, zostawia zapis.'
---

# Case study: zgoda na cookies na tej stronie

## Pytanie i założenia

Na stronie-CV chciałam wiedzieć, które sekcje są przydatne dla czytających, i zostawić każdemu realny wybór. Gotowe platformy zgód (CMP) rozwiązują to dobrze dla dużych serwisów, ale dokładają własny skrypt, własne cookies i kolejnego dostawcę danych. Zbudowałam więc baner w kodzie strony, z czterema zasadami:

1. Przed decyzją strona sama niczego nie zapisuje w przeglądarce (pamięta tylko motyw na czas wizyty, jeśli ktoś go przełączy) i nie łączy się z żadną usługą analityczną.
2. Odmowa jest tak samo łatwa jak zgoda.
3. Każde narzędzie o innym stopniu ingerencji ma osobną zgodę: Preferencje (zapamiętanie motywu między wizytami), Statystyki (Google Analytics 4 i własne dzienne liczniki zdarzeń) oraz Nagrania sesji i mapy ciepła (Mouseflow).
4. Dowód zgody nie mówi, kim jest odwiedzający, a awaria jego zapisu nigdy nie blokuje strony.

## Jak to działa

1. **Pierwsza wizyta.** Na komputerze u dołu strony pojawia się niski pasek, na telefonie karta przy dolnej krawędzi. Są w nim dwa równe przyciski, „Odrzuć wszystkie” i „Akceptuj wszystkie”, oraz „Dostosuj”. Baner nie blokuje przewijania ani klikania.
2. **Ustawienia.** Zakładka „Szczegóły” opisuje każdą kategorię: kto dostaje dane, jakie cookies powstają i na jak długo. Przełączniki są domyślnie wyłączone. Link prowadzi do polityki prywatności z tabelą wszystkich zapisów w urządzeniu.
3. **Decyzja działa od razu.** Przeglądarka zapisuje wybór. Dopiero po zgodzie strona pobiera Google Tag Manager, z wyłączonymi na stałe sygnałami reklamowymi.
4. **Dowód trafia na serwer.** Jeden rekord zapisuje się w mojej bazie w UE. Gdy to się nie uda, wybór i tak działa, a przeglądarka ponawia wysyłkę raz, przy następnej odsłonie.
5. **Zmiana albo wycofanie.** Link „Ustawienia prywatności” w stopce każdej strony otwiera ten sam panel. Wycofanie zgody usuwa cookies Google Analytics i Mouseflow i kończy nagrywanie, a kolejna strona już nie pobiera Google Tag Managera.
6. **Ponowne pytanie.** Strona pyta od nowa po 6 miesiącach, także po odmowie (dobra praktyka francuskiego organu CNIL), albo gdy zmieni się to, co przetwarzam.

## Dowód zgody

Art. 7 ust. 1 RODO każe wykazać, że zgoda została udzielona. Według wytycznych EDPB 05/2020 (pkt 108) nie wystarczy wskazać na poprawną konfigurację strony: trzeba umieć pokazać, kiedy, jak i na podstawie jakich informacji ktoś zdecydował. Dlatego każda decyzja, także odmowa, to jeden wiersz w bazie:

| Pole                                      | Co odpowiada                                                                              |
| :---------------------------------------- | :---------------------------------------------------------------------------------------- |
| `consent_id`                              | Która decyzja: losowy identyfikator, który odwiedzający widzi w ustawieniach              |
| `decided_at`, `received_at`               | Kiedy: czas z przeglądarki i czas serwera, którego odwiedzający nie może ustawić          |
| `policy_version`, `banner_hash`           | Co widział: wersja polityki i odcisk tekstu banera; pełne teksty są w publicznym archiwum |
| `site_version`                            | Jaki kod: publiczny i opatrzony datą commit, z którego zbudowano baner                    |
| `method`                                  | Jak zdecydował: „Akceptuj wszystkie”, „Odrzuć wszystkie” albo zapis ustawień              |
| `preferences`, `statistics`, `recordings` | Co wybrał, osobno dla każdej kategorii                                                    |
| `lang`, `action`                          | W jakim języku i czy to pierwszy wybór, zmiana czy wycofanie                              |

**Czego celowo nie zapisuję.** Adresu IP, user-agenta, kraju ani niczego, co pozwala rozpoznać urządzenie. Dowód nie wymaga identyfikacji osoby (EDPB 05/2020, pkt 106): kto się na niego powołuje, podaje swój `consent_id`.

**Zmiana decyzji.** To nowy wiersz. Wcześniejszych się nie edytuje.

**Jak długo.** 3 lata od decyzji, także po wycofaniu zgody, bo tak długo można dochodzić związanych z nią roszczeń. Potem dowód usuwa codzienne zadanie.

## Decyzje i kompromisy

Osobna zgoda na nagrania, ładowanie Google dopiero po zgodzie i zakres dowodu mają własne opisy pod tym artykułem. Tu są pozostałe wybory.

| Decyzja                                 | Odrzucona alternatywa               | Dlaczego                                                                                        | Koszt, który przyjmuję                                                |
| :-------------------------------------- | :---------------------------------- | :---------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| Własny baner w kodzie strony            | Gotowa platforma zgód (CMP)         | Bez dodatkowego dostawcy, skryptu i cookies; tekst banera i logika są publiczne i testowane     | Utrzymanie i zgodność z prawem są po mojej stronie                    |
| Brak podpisu kryptograficznego rekordów | Podpis HMAC albo łańcuch hashy      | Bazę i kod kontroluje ta sama osoba, a niezmienność kodu zapewnia publiczna historia w GitHubie | Rekord w bazie można teoretycznie zmienić; uczciwie to opisuję        |
| Brak kategorii marketingowej            | Rezerwowa kategoria „na przyszłość” | Przełącznik dla narzędzia, którego nie ma, nie byłby uczciwy                                    | Każde nowe narzędzie wymaga nowej wersji polityki i ponownego pytania |

## Jak to sprawdzam

Każda zmiana przechodzi automatyczne testy, zanim trafi na stronę:

- **Bez zgody.** Samo wejście na stronę nie tworzy żadnego zapisu ani połączeń poza moją domeną. Po odmowie nie ma żądania do Google.
- **Osobne zgody.** Zgoda wyłącznie na Statystyki nie wysyła ani jednego żądania do Mouseflow.
- **Wycofanie.** Cookies `_ga` znikają, a nagrywanie się kończy.
- **Równe przyciski.** „Akceptuj” i „Odrzuć” mają tę samą szerokość, wysokość i kolory na telefonie, tablecie i komputerze.
- **Awaria zapisu.** Przy błędzie serwera wybór działa, a wysyłka jest ponawiana dokładnie raz.
- **Zgodność z opisem.** Każde cookie, klucz w pamięci przeglądarki i domena musi być w rejestrze, z którego powstaje polityka prywatności. Baza nie może mieć kolumny na IP ani user-agenta.
- **Dostępność.** Obie zakładki banera przechodzą automatyczny audyt WCAG.

Ręcznie sprawdzam w trybie podglądu GTM i w GA4 DebugView, że po zgodzie dochodzą tylko zdarzenia z planu pomiaru. Po publikacji uruchamiam test zapisów na żywej stronie, żeby wyłapać to, co mógłby dodać hosting.

## Co dalej

- **Digital Omnibus.** UE pracuje nad zmianą zasad dotyczących cookies. Rada przyjęła stanowisko 21.10.2026 (m.in. zwolnienie dla zagregowanego pomiaru odbiorców i zakaz ponownego pytania przez 4 miesiące po odmowie), Parlament jeszcze nie. Do czasu wejścia zmian w życie baner działa według obecnych przepisów, a rejestr danych pozwoli szybko dostosować kategorie.
