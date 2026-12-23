# ADR-0143 P3b, krok 1: nadbudowy 2077 na dziewięciu domach (budowa)

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md
Cel i warunki użytkownika: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-nadbudowy.md
Projekt: `projekt.md`, obraz docelowy: `ark-po.png`, bryły i wymiary: `szkic2/typy2.mjs` i `szkic2/zestaw.mjs`, kontrole: `szkic2/licz2.mjs`. Wszystko w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/nadbudowy.

Wymiary i kolejność brył bierz ze szkicu. Kodu nie przeklejaj: szkic ma własny kolektor trójkątów i funkcje dłuższe niż 120 linii.

## Zakres
W tym PR: dziewięć domów za `?look=elewacje`. `stackTiers`, `planTiers` i dzisiejszy wygląd bez parametru zostają nietknięte.
Poza zakresem: reszta miasta (tabela z generatora, wersja średnia na 500 domach, włączenie domyślne), karp P4, zacieki (P3a-3), wejście gracza pod nadbudowę.
Bez zmian w core, sim, zapisie, złotym hashu i budżetach. Tekst dla gracza nie powstaje, atlas reklam bez nowych pól.

## Start i kolizje
- **P3a-2** (`crown.ts`, `story.ts`, `plan-far.ts`; te same `cell-plan.ts`, `cell-builder.ts` i dach): zacznij po jego scaleniu. Po rozpoczęciu sprawdź: ile miejsca zajmuje szczyt Koi za gzymsem (nadbudowa zaczyna się 3 m za licem) i czy attyka albo grzebień nie wchodzą w pomosty (Arkada +0,35 m, Wodociąg +0,93 m przed lico na wysokości od 0,95 m i 2,9 m nad dachem).
- **P1** (gałąź `feat/adr0143-pelna-moc`: `npr/*`, `city-look.ts`, `boot-params.ts`, `skyline*.ts`): wspólnych plików brak, jeśli nie dodasz pola do `CityLook`. Użyj istniejącego `facades`. Shader bez zmian. Przed oddaniem scal main i powtórz zrzuty, bo P1 zmienia światło.
- P1b zmienia paletę: barwy licz ze wzoru w kroku 1, nie z pikseli.
- Worktree innych agentów są nietykalne.

## Kroki (osobne commity)

### 1. Rama, części i tabela
Nowy katalog `packages/engine/src/renderer/mapcity/superstructure/`:
- `frame.ts`: `superFrame(f)` z frontu (`isFront` z `facade2077/assigned.ts`, najdłuższy taki front). Układ u, v, w; zapis do `MeshSink`; wycinanie tylnych ścian, których nikt nie widzi.
- `load.ts`: rejestr nośny. Element `{ kind, triangles }` i warstwa `{ u0, u1, w0, w1, v0, v1 }`. Rejestr zapisuje tylko test, w grze nic nie kosztuje.
- `parts.ts`: cokół, słup, rygiel, wspornik, pomost, balustrada, linia neonu, drabina, rury, klimatyzator, maszt, zbiornik.
- `assigned.ts`: tabela dziewięciu domów po `lookOfId` z powodem przy każdym; `superDesignOf(f)`. Akcent z `designOf(f)`, nie drugi raz wpisany.
- `colors.ts`: ściana = mix(tynk × 0,5; ton typu; waga typu), tony i wagi z `TON` w `typy2.mjs`.
Test `superstructure-table.test.ts`: dziewięć wpisów trafia w budynki miasta, każdy z `rise` w zakresie n typu; dwa stykające się obrysy (do 0,6 m) nie mają tego samego typu.

### 2. Kontrole przed bryłami
`packages/engine/test/superstructure-load.ts` (pomocnik) i `superstructure.test.ts`. Przenieś kontrolę z `licz2.mjs`: próbki co 0,4 m pod warstwą, pion 0,1 m, podpora do 1,6 m w poziomie, droga do dachu, rozpiętość belki do 8,1 m (kratownice do 20 m).
**Dodaj to, czego szkic nie łapie:** wolny koniec belki (rygla, dźwigara, siodła) dłuższy niż 1,2 m wymaga wspornika albo zastrzału, który dotyka jej w zewnętrznej połowie wysięgu. W Nawisie każda krawędź piętra ma cztery zastrzały.
Na sztucznych bryłach: przypadek tuż poniżej i tuż powyżej każdego progu.

### 3. Typy wpasowane
`types/arkada.ts`, `types/golebnik.ts`, `types/warsztat.ts`, `types/kapsuly.ts`. Każdy: `draw(frame, level)` dla `full`, `medium`, `far` oraz `envelope` z `adWall` i `roofPad` (albo null). Testy z kroku 2 na dziewięciu domach i na domach skrajnych z `KATALOG` w `typy2.mjs`, wersje pełna i średnia.

### 4. Typy przytłaczające
`types/nawis.ts`, `types/jarzmo.ts`, `types/akwedukt.ts`, `types/wodociag.ts`. Pilnuj:
- Nawis: nachylenie zastrzału równe nachyleniu krawędzi pięter, podciąg pod każdym piętrem, czoło +0,95 m.
- Jarzmo: pod blokiem co najmniej 3 m; przy bloku szerszym niż 8 m trzeci rząd prętów.
- Akwedukt: latarnia R 2,6 m wychodzi od -3,0 do +0,83 m; karp (ok. 6,4 m) mieści się pod nią, przed ciemnym łukiem.
- Wodociąg: na w67498760 dwa zbiorniki i miejsce na talerz.

### 5. Wpięcie
- `superstructure/index.ts`: `planNearSuper(sink, f, level, place)`, `planFarSuper(sink, f)`, `superEnvelope(f)`.
- `cell-plan.ts`: w `planNearFrames` (gałąź `front !== undefined`) i `planFarSolids` (`facades`) dom z tabeli idzie do nowych funkcji zamiast `planNearVertical` i `planFarVertical`. `lite` = wersja średnia, inaczej pełna.
- `canyon-signs.ts`: `planCanyonSigns(..., facades)` i `stackAd` biorą `adWall`, gdy dom jest w tabeli. Losowania w tej samej kolejności, więc reklamy innych domów się nie zmieniają. `cell-builder.ts:131` podaje `facades`.
- Talerz i sprzęt: `roofPad` zamiast ostatniej warstwy, `place` z `out == streetSide`. Akwedukt i Jarzmo bez `roofPad`. Klinika dostaje szyld 薬局 (pole 6 `AD_BANNERS`), nie ma pionowego LUBLIN 2077.
Test w `facade2077-cell.test.ts`: komórka kliniki z `facades` i bez.

### 6. Obraz
Migawka `e2e/npr-perf.spec.ts` z `?look=elewacje` obejrzana przed commitem, plik w `changelog.d/`. Zrzuty przed i po: kamery wizji `prog` i `dachy`; chodnik 80° z pozycji `gA`, `gB`, `gE`, `gD` (`szkic2/k7.json`, `k9.json`) i te same z pochyleniem 0° i 15° (`k1.json`); dach `dachA`, `dachC` (`k6.json`); dzień i noc; sylwetki z 20 i 50 m.

## Testy i mutacje
| Próg | Test z obu stron | Mutacje, które mają paść |
|---|---|---|
| wysięg 0,95 m | 0,94 przechodzi, 0,96 pada | × 0,5; × 3 |
| podpora 1,6 m | 1,55 i 1,65 | × 0,5; × 3 |
| pion 0,1 m | 0,09 i 0,11 | × 0,5; × 3 |
| belka 8,1 m | 8,0 i 8,2 | × 0,5; × 3 |
| wolny koniec 1,2 m | 1,15 i 1,25 | × 0,5; × 3 |
| wysokość `rise`, bez tolerancji | równo i +0,01 | × 0,5; × 3 na `rise` typu |
| limity trójkątów | patrz niżej | usunięcie poziomu `medium` |
| zakresy n i W × D typów | po obu stronach każdej granicy | × 0,5; × 3 |

Mutacje konstrukcji (każda ma zapalić test): usunięcie całego rodzaju elementów nośnych w każdym typie; usunięcie jednego zastrzału Nawisu; usunięcie pary wielkich wsporników Akweduktu; skrócenie prętów Jarzma o 0,3 m; przesunięcie zastrzałów Nawisu o 0,5 m w głąb. Usunięcie jednej z kilku nóg może przejść tylko wtedy, gdy reszta spełnia progi; wypisz takie przypadki w raporcie.
Istniejące testy `vertical-plan`, `roof-dish`, `map-city`, `city-props`, `sign-room` zostają bez zmiany asercji. Zmienią się dopiero przy włączeniu na całe miasto: narożnik warstwy w obrysie, wielokrotność 3 m, `top == rise`, talerz na ostatniej warstwie, płaski taras pod warstwami.
Na końcu `pnpm mutate --auto-progi --base origin/main` i raz `GATES_TSC_JOBS=2 pnpm gates`. Bez `pnpm typecheck`.

## Warunki przyjęcia
1. Podpora: 0 próbek bez podpory i 0 elementów bez drogi do dachu, dziewięć domów i domy skrajne, wersje pełna i średnia (szkic: 0 z 14 293).
2. Linia frontu równoległa do ściany ulicy (do 0,5°), środek na osi frontu albo osi okien (do 0,36 m w Ramenie, gdzie indziej do 0,1 m). Rogowe Jarzmo liczy się do swojego frontu.
3. Piętro wyżej równe albo węższe; wyjątki tylko nazwane: Nawis, Jarzmo, latarnia Akweduktu, wysunięta kapsuła, pomosty.
4. W obrysie poza wysięgiem do 0,95 m ku ulicy, zawsze wyżej niż 2,9 m nad chodnikiem. Ponad `rise` tylko maszty i małe zbiorniki. 5 m od zabytków.
5. Dwa materiały i jeden akcent na dom; sąsiedzi bez powtórek.
6. Trójkąty, suma dziewięciu: pełna do 8 500 (szkic 8 100), dom do 1 400; średnia do 145 na dom (890); daleka do 70 na dom (317). Bez nowych wywołań rysowania.
7. Trzy budżety zmierzone i podane w raporcie: test miasta (bez zmian przy wyłączonym parametrze), komórka 2:-1 z parametrem (szacunek +16 tys. wierzchołków), klatka phone-low z parametrem poniżej 1,47 mln trójkątów. Limitów nie podnosisz. Gdy komórka albo klatka się nie mieści, najpierw balustrady (1 728 z 8 100).
8. Noc: świecących pikseli nadbudów średnio nie więcej niż dziś w tych samych kadrach (szkic 0,23% wobec 0,33%), oświetlonych okien nie więcej niż dziś, górne piętra w „mrok 2”. Kadry, w których jest jaśniej niż dziś, wypisz.
9. Bez parametru 0 różnych pikseli.
10. Warstwy: co najmniej 5 z 6 w kadrze ulicy z uniesionym wzrokiem (`gA`, `gB`) i w kadrze dachu (`dachC`). **Kadr `dachy` ma w szkicu 4 z 6**; w grze sprawdź kable i gzyms, a jeśli dalej 4, zgłoś to, nie dokładaj świateł. Kable nie zasłaniają CEBULARZA, karpia ani okna latarni w `gB` i `gE`.
11. Niezależny oceniający: z 20 i 50 m w czerni odróżnia co najmniej 6 z 9 domów i żadnego nie nazywa „stosem pudeł”; głębia i sylwetka wobec wizji co najmniej 7/10.
12. Pliki do 500 linii, funkcje do 120.

## Raport
Do 2500 znaków: commity, dowód (test pada bez zmiany), trzy budżety, wyniki mutacji, kadry jaśniejsze niż dziś, czego nie sprawdzono (telefon, układ z karpiem P4).
