# ADR-0132 E3 i E3b: Mori, karta i głowa w generatorze, pokazana w klinice

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md
ADR (tylko odczyt): /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/adr/0132-generator-postaci-z-szesciu-widokow.md: „Decyzja”, „Modyfikacje pierwszych ośmiu postaci” (Mori), „Narzędzia dla agenta”, „Wartości”, „Test przyjęcia” E3 i E3b, „Przypadki brzegowe”. Umiejętność: `generator-postaci`.

## Punkt wyjścia (nie zaczynaj od zera)
Użytkownik przyjął kierunek: „nowy Mori w cieniowaniu arkuszowym to dobry kierunek”. Źródła: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22 (kopia skryptów na gałęzi origin/proby/generator-22-12, proby/gen22):
- `glowa2/` (droga B, włosy z pasm `strands.py`, farba `paint.py`, okulary i ucho `acc.py`, raport.md),
- `cien/glowaB` i `cien/mori-b.vrm` (głowa założona na ciało, mapa cienia twarzy, gładkie normalne),
- `modyfikacje/` i `modyfikacje/v2` (bryły mechaniczne, reguły konstrukcji), `seki/porty.py` (porty na karku),
- STYL.md i raport.md w każdym katalogu.
Katalog `ref/` to obrazy użytkownika: tylko inspiracja, nic z niego nie trafia do repo, tekstury ani narzędzia.

## Zakres, dwa PR-y z jednej gałęzi roboczej, w tej kolejności
**E3 (gałąź feat/adr0132-e3-mori-karta):** `tools/blender/characters/chars/mori/` z kartą (rola, wiek, cytaty z `ink` z plikiem i linią, modyfikacja z powodem i poziomem, przeciwwskazania, historia prób), `views.svg`, `dziennik.md`; `styles/cyberpunk.json` w kierunku z 22.12. Test: SVG przechodzi walidację, każdy cytat jest w pliku i linii z karty, dwa przebiegi dają te same bajty.
**E3b (gałąź feat/adr0132-e3b-mori-glowa od E3):** `head.py`, `paint.py`, `mech.py` przeniesione z prób, uporządkowane i z testem bajtów. Głowa drogą B na dzisiejszym ciele `ganger.vrm` z szyją dociętą i barwą skóry zgodną na szwie: twarz ok. 60 lat, własne pasma włosów (do 3000 trójkątów), okulary do czytania na nosie, wszczep w miejscu ucha z kablem do dwóch portów na szyi. Plik wynikowy POZA manifestem, więc gra się jeszcze nie zmienia.
Dwa lub trzy warianty włosów obok siebie na jednym arkuszu (dziś z przodu wyglądają jak czepiec: to główna wada do usunięcia).

## Warunki przyjęcia
- `blink` i `a` działają w podglądzie bez rozciągania brwi i szpar w ustach; pozostałe samogłoski w miarę możliwości, brak podany wprost.
- Dwa świeże procesy: te same bajty pliku. `hashf`, bez losowania i bez `create_uvsphere`.
- Trójkąty: twarz z szyją ok. 3200, włosy do 3000, okulary i wszczep do 1200. Podaj też całą postać, materiały i MiB obok limitów z „Wartości”.
- `pnpm podglad:postac` (nowe, na main od #2026): raport i arkusze nowego pliku obok dzisiejszego (`--dzis mori`); żadnej nowej wady przenikania wobec dzisiejszej.
- Zrzuty z pełnej gry w klinice, w rozmowie z Morim, dziś i po (lokalna podmiana wpisu manifestu tylko na czas zrzutu, bez commita), oraz kadr obok Seki. Cieniowanie w grze jest dzisiejsze, chyba że w main jest już `?shading=sheet`: wtedy pokaż oba.
- Zestaw do ślepej oceny (`pnpm ocena:slepa zestaw`) przygotowany; samej oceny nie rób, zrobi ją ktoś niezależny.
- Obejrzyj wszystkie arkusze sam i popraw w kilku obiegach, zanim oddasz. Sprawdź miejsca, w których próby zawodziły: linia włosów z przodu i z boku, szew szyi, okulary przed oczami, brzeg cienia pod żuchwą, kabel przy obrocie głowy.

## Poza zakresem
Ciało, dłonie, ubranie, protezy (E4), manifest i włączenie w grze (za zgodą użytkownika po obejrzeniu), zmiana shadera (ADR-0142), Seki.

## Kolizje
ADR-0142 C0/C1 (`npr/toon-shader.ts`), E0 (`models/manifest.json`), elewacje i `?look=` (miasto). Nie dotykasz żadnego z tych plików.

## Maszyna i oddanie
Jeden proces Blendera albo przeglądarki naraz, VITEST_MAX_WORKERS=2. Obszar Blendera nie wchodzi do CI: test bajtów ma mieć jawny opis, jak go uruchomić. Bramki `pnpm gates` do wyniku. Bez pusha, bez edycji rejestrów i ADR-ów. Raport do 1500 znaków w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0132-e3-raport.md, opisy PR-ów w pr-0132-e3.md i pr-0132-e3b.md tamże, arkusze w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0132-e3b/.
