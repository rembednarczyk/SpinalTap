# Brief B3c7 (ADR-0115): strona siatki GPS jako źródło ładowania kafli

Łańcuch Lublina B3c. Scalone B3c6d3b (#1650, 349c259a). Przeglądarka startuje nad kaflami wokół startu albo zapisu, gra czeka na kafle w promieniu 1564 m, a czytelnicy w sim i engine czytają tylko kafle z pamięci. GPS (`app`, `routeSteps` → `walk-pages` → `walk-paint`) nadal maluje strony siatki do celu bez pytania o kafle. Ten krok robi ze strony GPS źródło ładowania.

## Wzorzec
- **Streaming na żądanie.** Krok wyszukiwania drogi czeka na kafel, zamiast czytać ducha. Nazwa za ADR-0115: wiersz B3c7, wzorzec Lazy Load / Spatial Partition.
- **Connected component labeling** (etykiety spójnych obszarów stron liczone przy imporcie). Dają odpowiedź „nie ma drogi pieszo”, zanim wyszukiwanie zaleje całą osiągalną część siatki.
- Różnice opisz w raporcie.

## Start
- Gałąź `feat/mapa-kafle-b3c7` od `origin/main` (349c259a albo nowszy).
- Wejścia, czytaj tylko to:
  - `docs/tory/lublin-kod.md` (mapa kodu toru; zacznij od niej);
  - ADR-0115: wiersz B3c7 w tabeli etapów i akapity o GPS (grep „B3c7”, „walk-pages”; nie czytaj całego ADR, ma 600 KB);
  - wpisy G-1117 i G-1262 w `docs/glitches.md` (grep po ID);
  - rdzeń `docs/agenci-zasady.md`.
- Bramki przez `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c7-gates --pkgs app,sim`, czekanie `pnpm gates --wait`.
- Narzędzia:
  - pomiary kafli: `pnpm tiles:measure`;
  - przegląd: `pnpm reach:equal origin/main`, `pnpm ring:edge origin/main`.

## Warunki z poprzedniego kroku (v1650, v1650b, k1650)
- **Warunek (G-1262).** Na tym kroku warunek ma być zamknięty albo opisany:
  - `walk-pages.ts:63` sprawdza `holds()` tylko środka chunka;
  - `walk-paint.ts:122` czyta wysokość części w punkcie z innego kafla, np. (459,2; −15,1) w kaflu 2_1 przy wczytaniu nad QUAY z zleceniem koi_back;
  - skutek: ekran ładowania z `failed ["2_1"]` na stałe.

  Strona GPS ma czekać na swoje kafle, a malowanie ma czytać tylko kafle z pamięci, ze strażnikiem per punkt. Test sesji: wczytanie nad QUAY z każdym z 13 zleceń, bez błędu i bez odczytu ducha. Sonda weryfikatora do wglądu: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1650b-sonda-wraca.test.ts.txt.
- **Warunek (ADR-0115, B3c7).** Trasy GPS są takie same jak na main i bez zalewu co 4 m (G-1117). Test przyjęcia G-1117: marsz 40 m w stronę celu bez drogi pieszo liczy zalew najwyżej raz na zmianę strony, z pomiarem klatki przed i po.
- **Warunek (uwaga 3 weryfikacji #1391).** Plasterek trackera raz na klatkę. Test sesji z zegarem.
- **Warunek (decyzja 12.12).** Każda nowa stała progowa ma test, który pada przy poszerzeniu granicy i przy usunięciu strażnika.
- **Uwaga do sond.** Teleport bez wcześniejszego `tilesAt` wywraca minimapę (`hud-sync.ts:88`). Debug API sprowadza kafle przed teleportem, więc w sondach używaj go.
- **Uwaga (decyzja do sprawdzenia).** Etykiety liczone przy imporcie zmieniają pliki kafli. To oznacza przegląd kuratora i ponowny wypiek (`pnpm map:bake`, `pnpm tables:check`). Jeśli etykiety podwoją zakres, oddaj je osobnym krokiem i opisz to w raporcie.
- **Hipoteza do sondy.** GPS przy pierwszym wyznaczeniu trasy do celu za rzeką prosi o kafle tylko wzdłuż trasy, nie o całe osiągalne pole. Zmierz liczbę kafli i czas przed i po.

## Zakres i limity
- **Limit ok. 25 plików, twardy.** Przy większym zakresie oddaj spójną część z zielonymi bramkami, a resztę opisz jako następny krok.
- **Właściciel:** app (gps). Zmiany w sim albo engine tylko przez istniejące porty i fasady.
- **Gra równa main co do bitu przy całym mieście.** Złoty hash bez zmian; jeśli się zmieni, stop i raport.
- **Zasady pracy:**
  - nie pushuj; tylko nowe commity, bez amend i reset;
  - Conventional Commits po polsku ze stopką (także w commicie scalenia):
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - main wciągasz tylko przez `git merge origin/main -m "…"` ze stopką;
  - testy uruchamiasz z katalogu głównego worktree, ciężkie przez `/home/user/bin/seki-heavy`;
  - bez `npx`, bez `git stash`; `rm` tylko z pełną ścieżką;
  - nie przełączaj gałęzi w cudzych worktree;
  - `pnpm test:related` bez argumentów;
  - nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
- **Rejestry ostatnim commitem `docs:`:**
  - status G-1117 i G-1262;
  - T-311;
  - poprawki w `docs/tory/lublin-kod.md`.

## Raport
Raport zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c7-raport.md. Odpowiedź do orkiestratora ma najwyżej 2,5 tys. znaków:
- gałąź i commity;
- dowód: test pada bez zmiany i przechodzi z nią;
- liczby sondy;
- bramki: katalog `pnpm gates`;
- pytania do kuratora;
- czego nie sprawdzono.
