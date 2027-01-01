---
title: 'Audyt UX: cały przebieg'
summary: 'Zakres, pozostałe błędy, moje wybory i to, czego jeszcze nie wiem.'
---

# Audyt UX: cały przebieg

Przed otwarciem strony dla wyszukiwarek sprawdziłam ją według spisanego standardu UX. Poniżej jest to, co z tego wyszło: błędy, moje wybory i ich powody oraz to, czego jeszcze nie sprawdziłam.

## Jak przebiegał audyt

- **Zakres.** Trzy przejścia przez standard: dostępność (WCAG 2.2), szybkość i baner zgody, potem typografia, odstępy i reakcje na dotyk, na końcu pierwszy ekran i opisy projektów.
- **Podział pracy.** Standard przygotowałam z pomocą Gemini, a stronę sprawdził według niego Claude: przejrzał kod, zmierzył stronę w przeglądarce i do każdej uwagi podał miejsce oraz gotową poprawkę. Do czasu mojej decyzji nie zmienił żadnego pliku.
- **Kolejność.** Najpierw błędy, które przeszkadzają w korzystaniu ze strony, potem wygląd. Każda grupa poprawek to osobna zmiana, którą można sprawdzić i cofnąć.

## Co jeszcze znalazł audyt

- **Zgubiony fokus.** Przy obsłudze klawiaturą ramka pokazująca, gdzie jesteś, bywała ucięta albo zasłonięta banerem. Teraz pozostaje widoczna.
- **Za małe pola dotyku.** W małe linki i przełączniki trudno było trafić palcem. Reagują teraz na obszarze co najmniej 44 px, choć wyglądają prawie tak samo.

## Moje wybory

- **Litery na końcach linii.** Zauważyłam, że linie kończą się na „i”, „z” albo „w”, czego polska typografia unika. Audyt tego nie wykrył. Teraz strona pilnuje tego sama przy każdym budowaniu, a test sprawdza gotowe linie.
- **Mniej ruchu.** Lekkie wciśnięcie zostawiłam tylko głównym przyciskom, przyciskom banera i „Kopiuj adres”. Karty zmieniają jedynie kolor ramki, bo unoszenie sugeruje, że cała karta jest linkiem.
- **Tytuł banera bez rangi nagłówka.** Baner stoi w kodzie przed treścią, więc jego nagłówek byłby pierwszym na stronie. Jako zwykły tekst nie wyprzedza tytułu strony na liście nagłówków w czytniku ekranu.
- **Najpierw ryzyko, potem zmiana.** Przed wdrożeniem trzeba było sprawdzić dwa miejsca, w których poprawka mogła zaszkodzić: czy zabezpieczenia strony (CSP) nie zablokują szybszego banera i czy napisy na równych przyciskach zmieszczą się na ekranie 320 px.

## Czego jeszcze nie wiem

- **Prawdziwy iPhone.** Testy przechodzą w Chromium, Firefoksie i WebKit, czyli silniku Safari. Na prawdziwym iPhonie strony jeszcze nie sprawdzono.
- **Czytnik ekranu.** Automatyczny audyt dostępności przechodzi, ale nie zastępuje przejścia strony z czytnikiem ekranu.
- **Zdanie użytkowników.** Audyt mówi, czy strona spełnia standard. Nie mówi, czy rekruter szybko znajduje to, czego szuka. To pokaże dopiero badanie z ludźmi.
