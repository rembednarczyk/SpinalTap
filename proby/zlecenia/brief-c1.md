# C1: trzecia klatka w locie i tanie puste odświeżenia (ADR-0079, G-2103)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Worktree /home/user/SpinalTap/.claude/worktrees/klatki, gałąź perf/trzecia-klatka od origin/main. Pomiary i plan (jeszcze nie na main): `git show origin/rejestr-1374:docs/adr/0079-urzadzenie-docelowe-i-apk.md` („Piąty pomiar”, „Szósty pomiar”) i `git show origin/rejestr-1374:docs/plany/odchudzanie-miasta.md` (C1). ADR-u i planu nie edytuj w tej gałęzi (kolizja); gotowe zdania oddaj w raporcie.

## Co wiemy z telefonu
- Krakowskie: klatka 37,5 ms, p95 56-63. Trzy klatki w locie: 30,8 ms, p95 48,8. Rynek: 29,0 na 26,1, p95 50-54 na 36,4.
- Odświeżenia bez rysunku (GpuPacer odmówił) zjadają 5,2 ms procesora na klatkę na Krakowskim i 2,8 na Rynku, bo gra przygotowuje całą klatkę, zanim spyta kartę. Z pytaniem na początku (`FrameGate` w `packages/app/src/frame-gate.ts`, tylko pomiar): 1,2 i 0,7. Sama ta zmiana klatki NIE skróciła (+3,1 i +2,5 ms), więc ustal z kodu i z atrapy telefonu (`packages/app/test/fixtures/phone.ts`), dlaczego, i nie wprowadzaj jej do gry, jeśli wydłuża klatkę także razem z trzema klatkami. Obietnica bez dowodu jest gorsza niż brak zmiany.

## Zakres
1. `GpuPacer`: trzy klatki w locie na karcie, która nadąża; dwie tam, gdzie klatka karty trwa długo (SwiftShader w CI, G-029: kolejka 12 s i zawieszony klik). Wybierz najprostszą regułę: albo rodzaj karty (silnik czyta już nazwę renderera, sprawdź, gdzie), albo zmierzony czas od `drawn()` do sygnału. Uzasadnij jednym zdaniem. Ekran ładowania i `start-prep` zachowują się jak dotąd.
2. Pomiar `?koszt=karta`: okna mają dalej sens, gdy gra sama ma trzy klatki. „2 klatki w locie” w miejscu „3 klatki w locie”; „równe 30 kl./s” z trzema klatkami. Teksty PL i EN, odpowiedź o ograniczniku bez fałszywych zdań. Czas biegu bez zmian.
   Dodaj do nagłówka wyniku przeglądarkę: nazwę, wersję i czy to WebView (`; wv)` w userAgent albo `navigator.userAgentData`), jednym krótkim polem. Powód: pomiary 4, 5 i 6 miały różną wysokość okna (271, 347, 271 px) i użytkownik przypuszcza, że Chrome zachowuje się inaczej niż inne okna. Bez danych osobowych i bez wysyłania czegokolwiek.
3. Puste odświeżenia: tylko gdy punkt „Co wiemy” da dowód zysku; w przeciwnym razie opisz w raporcie i zostaw.

## Dowód
- Test na atrapie zegara i karty: przy karcie szybszej niż 100 ms klatek jest więcej i kolejka ma najwyżej trzy; przy karcie 500 ms kolejka ma najwyżej dwie. Pada bez zmiany.
- Kroki symulacji i wejście gracza: te same przy trzech klatkach (symulacja nie zależy od ogranicznika). Zmierz na atrapie, o ile ms później obraz pokazuje ruch gałki (dwie i trzy klatki), podaj liczby.
- Utrata kontekstu, powrót z tła, wczytanie zapisu: kolejka się czyści.
- Obraz bez zmian: nie potrzeba zdjęć, jeśli diff nie dotyka rysowania.
- Mutacje na GitHubie (S/mutacje-ci.md), najwyżej 12. `pnpm gates` raz na końcu przez seki-heavy (S/brief-rules.md).
- Kolizje: `npr/*`, `mapcity/*` mają inni. `boot-params.ts` najwyżej jeden wiersz.

## Oddajesz
Commity (bez pusha), opis PR S/pr-c1.md (bez wiersza tytułu, dla gracza: co się poprawi na telefonie i czego nie sprawdzono), changelog.d, zdania do ADR-0079, adresy pomiaru.
