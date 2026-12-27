---
id: '0013'
title: 'Szybkość mierzona w prawdziwych wizytach, tylko po zgodzie'
summary: 'Test w laboratorium pokazuje, czy strona może być szybka. Czy jest szybka na telefonach odwiedzających, mierzę u osób, które zgodziły się na Statystyki, tym samym Google Analytics i bez kolejnej firmy.'
status: accepted
date: 2026-12-22
topic: measurement
---

# ADR-0013: Szybkość mierzona w prawdziwych wizytach, tylko po zgodzie

## Kontekst

Lighthouse w CI mierzy każdą stronę przed publikacją, ale na jednym,
symulowanym telefonie. Nie mówi, jak strona działa na słabszym urządzeniu
i wolnej sieci. Google ocenia to trzema wskaźnikami Core Web Vitals: LCP
(kiedy widać główną treść), INP (jak szybko strona reaguje na kliknięcie)
i CLS (czy układ nie skacze). Publiczny raport z Chrome (CrUX) obejmuje tylko
strony o większym ruchu, więc tej strony może w nim nie być.

Po pierwszym wdrożeniu Cloudflare domyślnie dodawał na stronach skrypt Web
Analytics, który mierzy te wskaźniki, ale działał przed zgodą. Został
wyłączony.

## Decyzja

- Wskaźniki mierzy biblioteka `web-vitals` od Google. Jest częścią
  kodu strony i pochodzi z mojej domeny, bez dodatkowej firmy. Pobiera się
  dopiero po zgodzie na Statystyki, więc pozostałe osoby nie pobierają
  niczego.
- Wyniki trafiają do GA4 jako zdarzenie `web_vitals` z planu pomiaru: nazwa
  wskaźnika, wynik, ocena i losowy numer pomiaru.
- To nowy cel przetwarzania, więc jest opisany w banerze i polityce
  prywatności, a polityka dostała wersję główną 3.0. Strona ponownie pyta
  o zgodę.
- Własny licznik (ADR-0009) nie zapisuje szybkości. Wyniki są wysyłane po
  kilka naraz przy opuszczaniu strony i mogłyby wyczerpać limit żądań do
  `/api/*`, z którego korzysta też dowód zgody.

## Rozważane alternatywy

- **Cloudflare Web Analytics.** Gotowe rozwiązanie, ale to kolejny odbiorca
  danych i skrypt, który też trzeba by uruchamiać dopiero po zgodzie.
- **Tylko Lighthouse i CrUX.** Bez żadnego pomiaru w przeglądarce, ale
  Lighthouse nie zna prawdziwych urządzeń, a CrUX potrzebuje większego ruchu.
- **Szablon web-vitals w GTM.** Mniej kodu na stronie, ale pomiar byłby poza
  repozytorium, planem pomiaru i testami.

## Konsekwencje i kompromisy

- Wyniki opisują tylko osoby ze zgodą na Statystyki, a przy małym ruchu są
  orientacyjne. INP i CLS nie każda przeglądarka potrafi zmierzyć.
- GA4 w zwykłych raportach nie liczy percentyli. Próg Google (75% wizyt
  z dobrym wynikiem) sprawdzam więc udziałem zdarzeń z oceną `good`.
- Wynik może zostać wysłany więcej niż raz z jednej odsłony, gdy się pogorszy.
  `metric_id` pozwala usunąć powtórzenia w BigQuery (Release 5).

## Jak to sprawdzamy

- `tests/consent.spec.ts`: bez zgody i po odmowie biblioteka się nie pobiera;
  po zgodzie zdarzenie ma dokładnie parametry z planu; po wycofaniu zgody nic
  nie trafia do `dataLayer`.
- `tests/gtm-event.test.ts`: wygenerowany tag GTM wysyła zdarzenie z tymi samymi
  parametrami.
- `worker/events.test.ts`: własny licznik odrzuca `web_vitals`.
