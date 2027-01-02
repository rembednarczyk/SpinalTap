# G-2215: migawka przechodnia z torbą przekracza 90 s w CI (blokuje scalenia)
Zasady: /tmp/claude-0/s/999399459739/scratchpad/brief-rules.md. Plik: `e2e/npr-perf.spec.ts`, „a shopper with her bag matches the approved snapshot”. Powiązany G-1440 (własny start gry). Typ: poprawka testu albo gry, zależnie od przyczyny.

## Co wiadomo (orkiestrator, 02.01)
- Zwykle test trwa 46-54 s (d162c9d82, 60954a1d6, e8f00e775). Na 82842ca90 (ten sam kod gry co e8f00e775) obie próby przekroczyły 90 s, choć sąsiednie testy szły w tempie zwykłego biegu (50, 30, 41, 31 s). Ponowienie zadania było zielone.
- Ślad drugiej próby (S/g2215-slad.trace, klatki `screencast-frame`): pierwsza klatka po 15,4 s, potem 25,5; 25,9; 34,9; 35,5; 47,0; 63,8; 88,1 s. Test nie wisi, tylko pojedyncze klatki liczą się 9-24 s. Zegar na obrazie pokazuje 10:21, więc skok czasu był już zrobiony.
## Zadanie
1. Zmierz w stronie (`performance.now()` przy każdym kroku), co zajmuje te klatki: `tilesAt`, `step`, `wait(13 h 21 min)`, strojenie kafli, budowa programów, sonda mokrego bruku (`citySettled` czeka na klatkę bez sondy), `capture`. Powtórz co najmniej 5 razy, także z obciążonym procesorem, i znajdź, co robi z 50 s ponad 90.
2. Usuń przyczynę. Jeśli klatka gry potrafi trwać kilkanaście sekund także u gracza, to wada gry: napisz i napraw u źródła albo zgłoś osobno. Jeśli to praca samego testu, skróć scenę (np. krótsza droga do zdjęcia, mniej klatek oczekiwania, wspólna gra z innym przypadkiem bez zmiany obrazu).
3. Nie wolno: podnosić limitu czasu, zmieniać migawki ani progów, usuwać sprawdzenia drugiej klatki.
## Przyjęcie
Cel: najwyżej 45 s w CI w typowym biegu (50 % limitu), ta sama migawka co do progu, pomiar przed i po w raporcie.
## Kolizje
Kucanie (`clips/*`), lampiony (`wet-beyond`, `wet-mirror`), cieniowanie (`figure-line`, `line-art`). Jedna przeglądarka naraz przez `seki-heavy`.
