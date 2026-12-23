---
id: '0002'
title: 'Consent Mode w trybie Basic na produkcji, Advanced tylko na stagingu'
summary: 'Dopóki odwiedzający nie zgodzi się na statystyki, strona nie łączy się z Google. Tryb, który wysyła Google sygnały także bez zgody, sprawdzę wyłącznie na stronie testowej, na sztucznym ruchu.'
status: accepted
date: 2026-12-15
featured: true
---

# ADR-0002: Consent Mode w trybie Basic na produkcji, Advanced tylko na stagingu

## Kontekst

Google Consent Mode v2 ma dwa warianty wdrożenia:

- **Basic:** tagi Google ładują się dopiero po zgodzie. Bez zgody Google nie
  dostaje żadnych danych.
- **Advanced:** tagi ładują się zawsze, a przy odmowie wysyłają pingi bez
  cookies. Google używa ich do modelowania brakujących danych.

Modelowanie behawioralne w GA4 wymaga trybu Advanced i progów ruchu: co
najmniej 1000 zdarzeń dziennie przy odmowie przez 7 dni oraz 1000 dziennych
użytkowników ze zgodą przez co najmniej 7 z 28 dni. Strona-CV nie osiągnie
tych progów, więc Advanced dawałby ryzyko bez korzyści.

## Decyzja

- Produkcja działa w trybie **Basic**: GTM ładuje się dopiero po zgodzie na
  Statystyki i od razu dostaje zapisany stan zgody.
- `ad_storage`, `ad_user_data` i `ad_personalization` są na stałe ustawione
  na `denied`, bo strona nie ma kategorii marketingowej.
- Po wycofaniu zgody strona ustawia przełącznik Google `ga-disable-<ID>`,
  zanim przekaże zmianę do GTM. Sama zmiana `analytics_storage` na `denied`
  by nie wystarczyła: uruchomiony już tag GA4 wysyłałby do końca odsłony pingi
  bez cookies, czyli działałby jak w trybie Advanced. Zostaje jeden wyjątek:
  GA4 wysyła zdarzenia partiami, więc zdarzenie zebrane tuż przed wycofaniem
  może wyjść jeszcze kilka sekund po nim. Nic późniejszego nie jest zbierane.
- Tryb **Advanced** działa wyłącznie na stagingu, na ruchu syntetycznym z
  testów, żeby pokazać na `/lab`, czym różnią się dane w obu trybach.

## Rozważane alternatywy

- **Advanced na produkcji.** Pełniejsze raporty dzięki modelowaniu, ale
  tylko powyżej progów, których ta strona nie osiągnie. Do tego wysyłanie
  pingów do Google bez zgody jest dyskusyjne w świetle art. 399 Prawa
  komunikacji elektronicznej.
- **Bez Consent Mode, tylko blokada GTM.** Prostsze, ale hity nie niosłyby sygnału zgody, a server-side GTM (R4) ma po nim egzekwować zgodę i odrzucać hity bez `analytics_storage=granted`.

## Konsekwencje i kompromisy

- GA4 nie widzi osób, które odmówiły. Wskaźnik akceptacji liczymy więc
  wyłącznie z rejestru zgód w D1 (ADR-0003), nie z GA4.
- Raporty GA4 będą zaniżone o osoby bez zgody i nie będą modelowane. Na
  `/lab` piszemy to wprost.
- Staging wymaga osobnego środowiska i oznaczania ruchu testowego, żeby nie
  trafiał do produkcyjnej usługi GA4.

## Jak to sprawdzamy

Decyzja przyjęta w Release 2 dla produkcji. Część o stagingu z trybem
Advanced wejdzie razem z sGTM (Release 4). Testy Playwright w CI
(`tests/consent.spec.ts`, `tests/privacy.spec.ts`):

- przed decyzją i po odmowie: zero żądań do domen Google, także po
  ponownym wczytaniu strony,
- po zgodzie na Statystyki: GTM się ładuje, a pierwsze polecenie `consent`
  w `dataLayer` ma `analytics_storage: granted` i wszystkie sygnały
  reklamowe `denied`,
- po wycofaniu zgody: `ga-disable` jest włączone, do `dataLayer` nie trafiają
  nowe zdarzenia, cookies GA4 znikają, a na kolejnej stronie GTM się nie
  ładuje.
