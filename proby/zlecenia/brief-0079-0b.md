# Brief: etap 0b, `?koszt=karta` (ADR-0079, G-2103)
Zasady: brief-rules.md. Baza: origin/main. Worktree `karta`, gałąź `feat/adr0079-0b-karta`. PR: pr-0079-0b.md. Pakiety: app (`city-cost*.ts`, `screen-period.ts`), engine (`renderer/gpu-pacer.ts`, `renderer/trial/*`, `perf/*`).
Przeczytaj: ADR-0079 „Trzeci pomiar”, docs/plany/odchudzanie-miasta.md (etap 0), G-2103.

## Po co
Procesor na telefonie bierze 19,9 ms, klatka 30,6 ms, p95 52 ms, ekran 16,2 ms. Pomiar ma jednoznacznie powiedzieć, co trzyma klatkę: ekran (20 ms nie mieści się w jednym odświeżeniu), karta, czy nasz GpuPacer (opuszcza całe odświeżenie, gdy karta ma dwie klatki).

## Co
1. Przebieg `?koszt=karta`, do 5 min, baza między częściami, ta sama scena i jakość co `miasto`:
   połowa pikseli, dwa razy więcej pikseli, odczyt 1 piksela po klatce (klatka razem z kartą), GpuPacer z 3 klatkami w locie, bez kreski i bufora geometrii, równe 30 kl./s (rysowanie co drugie odświeżenie, symulacja 60 kroków na sekundę).
2. W każdym oknie dodatkowo: udział klatek trwających 1, 2, 3 i więcej odświeżeń oraz ile razy GpuPacer opuścił rysowanie. To samo dopisać do `?koszt=miasto`.
3. Wynik kończy się jednym zdaniem dla człowieka: co trzyma klatkę albo że pomiar tego nie rozstrzyga, z liczbą. Reguła tego zdania w kodzie, z testem na modelu telefonu: trzyma ekran, karta, pacer, nic.
4. Wiersz do wklejenia krótszy niż dziś, bez powtarzania tego samego w każdej bazie.

5. Pytanie użytkownika z 25.12: czy nasz ogranicznik nie blokuje potencjału. W `main.tsx` pacer pyta kartę dopiero po `session.render` i `renderer.frame`, więc opuszczone odświeżenie i tak kosztuje procesor. Policz, ile czasu procesora idzie na odświeżenia bez rysunku, i dodaj okno „pytanie na początku” (opuszczone odświeżenie robi tylko kroki symulacji). Wynik ma odpowiadać wprost: ogranicznik blokuje o tyle ms albo nie blokuje.
6. Doświadczenie z PodRcr (docs/DECISIONS.md, „Limit 60 klatek”, `src/core/FrameLimiter.ts`): stały odstęp terminu klatki dał równość. Okno „równe 30” zrób tą samą zasadą. Automatyczna rozdzielczość (E3e) dopiero po limicie (E3d).

## Czego nie robić
Limit 30 kl./s i nowe ustawienie pacera tylko w pomiarze. Gra bez parametru bez zmian (0 nowych liczników, 0 różnic w obrazie). Pomiar nie zapisuje gry.

## Kolizje
P1d-1, P1b i P3b-2 ruszają engine/npr i mapcity, nie te pliki. `boot-params.ts` i i18n wspólne: dopisuj na końcu grup.

## Przyjęcie
Testy na atrapie zegara i karty dla czterech przypadków z punktu 3, każdy próg z obu stron. Przebieg w Chromium: wszystkie okna dochodzą do końca i wracają do bazy. Instrukcja dla użytkownika do 5 zdań w opisie PR.
