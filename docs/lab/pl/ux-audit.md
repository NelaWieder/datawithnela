---
title: 'Audyt UX: co poprawiłam na tej stronie'
summary: 'Wszystkie testy były zielone, a strona nadal miała błędy. Pokazał je audyt i uważne oglądanie strony.'
---

# Audyt UX: co poprawiłam na tej stronie

Przed otwarciem strony dla wyszukiwarek sprawdziłam ją według spisanego standardu UX. Poniżej jest to, co z tego wyszło: błędy, moje wybory i ich powody oraz to, czego jeszcze nie sprawdziłam.

## Jak przebiegał audyt

- **Zakres.** Trzy przejścia przez standard: dostępność (WCAG 2.2), szybkość i baner zgody, potem typografia, odstępy i reakcje na dotyk, na końcu pierwszy ekran i opisy projektów.
- **Podział pracy.** Standard przygotowałam z pomocą Gemini, a stronę sprawdził według niego Claude: przejrzał kod, zmierzył stronę w przeglądarce i do każdej uwagi podał miejsce oraz gotową poprawkę. Do czasu mojej decyzji nie zmienił żadnego pliku.
- **Kolejność.** Najpierw błędy, które przeszkadzają w korzystaniu ze strony, potem wygląd. Każda grupa poprawek to osobna zmiana, którą można sprawdzić i cofnąć.

## Co znalazł audyt

- **Nierówny wybór w banerze.** Na telefonie „Akceptuj wszystkie” było dwa razy szersze niż „Odrzuć wszystkie”, a to podpowiada odpowiedź. Test porównywał tylko style w kodzie, więc niczego nie zauważył. Dziś mierzy przyciski na ekranie, w pięciu szerokościach.
- **Wolny pierwszy widok.** Baner czekał na skrypt i opóźniał wyświetlenie CV do 2,6–2,7 s. Teraz pojawia się razem ze stroną, a ten sam pomiar daje 0,9 s.
- **Zgubiony fokus.** Przy obsłudze klawiaturą ramka pokazująca, gdzie jesteś, bywała ucięta albo zasłonięta banerem. Teraz pozostaje widoczna.
- **Za małe pola dotyku.** W małe linki i przełączniki trudno było trafić palcem. Reagują teraz na obszarze co najmniej 44 px, choć wyglądają prawie tak samo.

## Moje wybory

- **Wygląd przed regułą.** Zalecenie mówi o najwyżej 75 znakach w linii. Po wdrożeniu połowa szerokiej karty była pusta, więc odrzuciłam ten układ. Z trzech wariantów wybrałam etykiety po lewej i opis po prawej: karta jest wypełniona, a punkty można przejrzeć po samych nazwach. Linie są za to dłuższe, do około 110 znaków.
- **Litery na końcach linii.** Zauważyłam, że linie kończą się na „i”, „z” albo „w”, czego polska typografia unika. Audyt tego nie wykrył. Teraz strona pilnuje tego sama przy każdym budowaniu, a test sprawdza gotowe linie.
- **Mniej ruchu.** Lekkie wciśnięcie zostawiłam tylko głównym przyciskom, przyciskom banera i „Kopiuj adres”. Karty zmieniają jedynie kolor ramki, bo unoszenie sugeruje, że cała karta jest linkiem.
- **Tytuł banera bez rangi nagłówka.** Baner stoi w kodzie przed treścią, więc jego nagłówek byłby pierwszym na stronie. Jako zwykły tekst nie wyprzedza tytułu strony na liście nagłówków w czytniku ekranu.
- **Najpierw ryzyko, potem zmiana.** Przed wdrożeniem trzeba było sprawdzić dwa miejsca, w których poprawka mogła zaszkodzić: czy zabezpieczenia strony (CSP) nie zablokują szybszego banera i czy napisy na równych przyciskach zmieszczą się na ekranie 320 px.

## Czego jeszcze nie wiem

- **Prawdziwy iPhone.** Testy przechodzą w Chromium, Firefoksie i WebKit, czyli silniku Safari. Na prawdziwym iPhonie strony jeszcze nie sprawdzono.
- **Czytnik ekranu.** Automatyczny audyt dostępności przechodzi, ale nie zastępuje przejścia strony z czytnikiem ekranu.
- **Zdanie użytkowników.** Audyt mówi, czy strona spełnia standard. Nie mówi, czy rekruter szybko znajduje to, czego szuka. To pokaże dopiero badanie z ludźmi.
