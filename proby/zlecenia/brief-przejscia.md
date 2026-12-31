# Miejsca, w których Seki i przechodnie utykają: G-2308, G-2309, G-2310
Zasady: S/brief-rules.md (od sekcji „Tempo od 28.12”), umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Treść glitchy: `awk "/^### G-2308 /{f=1;print;next} /^### /{f=0} f" docs/glitches.md` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Worktree /home/user/SpinalTap/.claude/worktrees/przejscia, gałąź fix/przejscia-pieszych od origin/main. Najpierw `pnpm install --offline --frozen-lockfile`. Praca LEKKA: symulacja i pomiary, bez zdjęć (najwyżej jeden podgląd miejsca).

## Stan
Schody i chodzenie po nich: #2218 i #2231 (S/brief-schody.md, S/brief-schody3.md, S/pr-schody3.md, pomiary w S/schody*). Kod: `packages/sim/src/content/lublin/{castle-stairs,step-bands,step-landings}.ts`, `MAX_WALK_SLOPE` 0,70. Trzy miejsca wyszły w pomiarach przy #2231, bez ustalonej przyczyny.

## Kolejność (osobny test, który pada na main, i osobny commit na glitch)
1. Jeden skrypt pomiaru, wynik S/przejscia/przed.json, ten sam mierzy „po”: Seki idzie i biegnie w dół, w górę i na skos przez każde schody miasta (kilka torów na schody, wejście z różnych stron), a przechodnie idą wszystkimi torami pieszych. Zapisz każdy postój ponad 2 s z przyczyną (stromizna, próg, bryła, koniec toru). To pokaże, czy podobnych miejsc jest więcej.
2. **G-2308 (S3):** Seki staje tuż za schodami przy (603,1; −184,6) i (−288,7; −6,5). Najpierw przyczyna z liczbami. Poprawka ma usuwać przyczynę wszędzie, gdzie występuje, bez wyjątku dla współrzędnych.
3. **G-2309 (S4):** tory w436266760 przy (559,9; 103,5) i w56965515 przy (733,1; 160,9) kończą się na przeszkodzie. Na pierwszym jest odcinek 1,1 m poniżej otoczenia: sprawdź NMT i OSM, zanim uznasz to za błąd terenu. Teren i położenie rzeczy zgodne z prawdziwym miastem zostają, wtedy zmienia się tor.
4. **G-2310 (S4):** tłum omija ścianę kliniki w67499277 o 32 cm szerzej niż sąsiednie. Porównaj bryłę portalu z rysunkiem (portal 3D z #2219). Napraw, jeśli bryła jest szersza od rysunku; jeśli odstęp jest potrzebny, oddaj liczbę i wniosek.
Miejsca znalezione dodatkowo w punkcie 1: napraw tylko te z tą samą przyczyną, resztę wypisz do rejestru (miejsce, przyczyna, skutek).
Wolno oddać częściowo.

## Warunki przyjęcia
- W obu miejscach G-2308 Seki przechodzi chodem i biegiem w obie strony, bez zatrzymania i bez skoku wysokości większego niż stopień.
- Żadne przejście dostępne dziś się nie zamyka i nie otwiera się droga tam, gdzie jej być nie powinno (mury, balustrady, skarpy nad 0,70).
- Przechodnie na obu torach idą dalej; nie przybywa postojów na innych torach.
- Koszt kroku symulacji bez mierzalnego wzrostu (pomiar przeplatany).
- Złote ślady (`determinism`, `traffic-golden`, `police-unit-golden`): nie wpisujesz ich, podajesz listę, wartości i przyczynę w S/przejscia/slady.txt.
- Mutacje docs/mutacje/przejscia-pieszych.json z `--auto-linie --base origin/main` (S/mutacje-ci.md).

## Kolizje
Kafle `packages/app/public/map/*.props.json`, `tools/osm-import/src/{props-decals,decal-walls,graffiti-*}.ts` i `core/world/decals.ts` zmienia PR #2246 (graffiti): nie ruszaj ich; jeśli przyczyna leży w kaflach, opisz ją i zostaw. `packages/sim/src/world/police-*` i `systems/police-*` należą do #2244. Cieniowanie: `engine/src/npr/toon-*`. Rejestru i docs/topografia.md nie edytujesz; zmianę terenu albo położenia opisz osobno dla kuratora.

**Oddaj:** opis PR S/pr-przejscia.md (ok. 1500 znaków), wpis w changelog.d/, raport do 1500 znaków.
