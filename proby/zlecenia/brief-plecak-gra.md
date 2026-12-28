# G-2149: plecak z generatora (wersja 2) w grze, w miejsce dodatku `bag`
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad, K=S/gen22/katalog/plecak-2 (raport.md, mods/plecak.py, glb/, arkusze/, gra/). Worktree /home/user/SpinalTap/.claude/worktrees/plecak, gałąź feat/plecak-z-generatora z origin/main **po scaleniu tułowia (G-2110)**. Użytkownik 28.12: „Plecak bardzo dobry, wpinamy”. Kształt i wzór są przyjęte: nie projektuj od nowa.

## Zakres
1. **Generator w repo:** kod modelu do `tools/blender/...` tam, gdzie inne ubrania i dodatki, z testem własnym (`NO_SELF_TEST` tylko z powodem) i opisem, jak odtworzyć pliki. Bez zdjęcia użytkownika i bez wzmianki o marce.
2. **Dwie poprawki obrazu przed wpięciem:** (a) wierzch klapy i lamówki od przodu w czarnym, brązowym i grafitowym najwyżej 2,5 raza jaśniejszy niż z tyłu (dziś ok. 6 w czarnym); (b) jasna nitka na zewnętrznej krawędzi lewej kieszeni dorosłego niewidoczna z 3 m. Reszta wad z raportu tylko, jeśli nic nie kosztuje.
3. **Gra:** dodatek `bag` (`model-accessories.ts`, `model-dress.ts`, `model-variant.ts`, `crowd-look.ts` BAGS) bierze nowy model. Dopasowanie na ciało: dziecko civilian (Hina, Nao), dorosły civilian (długie włosy), ganger, kaito i pozostałe ciała, które dziś losują `bag`; ciało bez własnego dopasowania dostaje najbliższe, z pomiarem szpary i przebicia. Cztery wersje szczegółowości, progi 14, 32 i 63 m. Normalne z pliku, nie przeliczane. Tekstura jedna, mipmapy włączone, także w KTX2.
4. **Kolory:** dzisiejsze cztery oraz koniak w puli mieszkańców, grafitowy dla Nao, wiśniowy Hiny bez zmian, jeśli taki ma dziś. Dodanie piątego koloru nie może przelosować innych cech wyglądu mieszkańców ani zmienić, kto ma plecak: pokaż to testem na liście postaci przed i po.
5. **Kto nie nosi:** Mori bez plecaka; uzbrojeni jak dziś bez niego. Plecak leży na plecach w ruchu przez `back-pack.ts` (`restPack`): sprawdź, czy stałe pasują do nowego kształtu. Ruch rąk i tułowia bez zmian.
6. Stary kształt `bag` znika z kodu, jeśli nic go już nie używa (torba w ręce `carry_bag` i torba łupów to osobne rzeczy, zostają).

## Obraz i koszt
Zdjęcia w samej grze i w podglądzie: Hina, Nao, dorośli czterech ciał, stój, chód, bieg, siad, kucanie, padanie, z tyłu, z boku i od przodu skosem, dzień i noc przy szyldzie, z 1,5, 3, 10 i 30 m, także `?look=full` i `?quality=low`. Pokaż przed i po. Tłum: liczba rysowań i trójkątów, czas klatki na procesorze, pamięć tekstur i czas wczytania przed i po. Plecak nie może dodać osobnego rysowania na postać ponad dzisiejsze.
Skaner, obrys, cień i zanikanie postaci obejmują plecak.

## Dowód
Testy: obecność normalnych i mipmap, wybór wersji, kolory, kto nosi, brak przelosowania, szpara i przebicie na każdym ciele w klipach. Migawki NPR obejrzane przed commitem. Mutacje docs/mutacje/plecak-gra.json, `--ci`. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Opis PR S/pr-plecak.md, pierwszy wiersz „Naprawia: G-2149”; changelog.d; wiersz w ADR-0132 przy K1. Bez pusha.
