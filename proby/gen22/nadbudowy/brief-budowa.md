# ADR-0143 P3b, krok 1: nadbudowy 2077 na dziewięciu domach (budowa)

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md
Cel i warunki użytkownika: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-nadbudowy.md
Projekt: `projekt.md`. Obraz docelowy: **noc `ark-noc-po.png`**, dzień i sylwetki `ark-po.png`. Jeden wariant. Bryły, wymiary i światło: `szkic4/typy2.mjs` i `szkic4/zestaw.mjs`, kontrole: `szkic4/licz2.mjs`, miary światła: `szkic4/pomiar.py`, `szkic4/mierz.py`, `szkic4/rabek4.py`, kamery: `szkic4/kadry.json`. Starsze katalogi `szkic2` i `szkic3` służą tylko do porównań. Wszystko w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/nadbudowy.

Wymiary i kolejność brył bierz ze szkicu. Kodu nie przeklejaj: szkic ma własny kolektor trójkątów i funkcje dłuższe niż 120 linii.

## Noc: jedno serce na dom
Ściany i dachy zostają w „mrok 2”. Światło skupia się w jednym wielkim, nazwanym miejscu, bez równych siatek małych okien. Zwykłe okna nadbudów są ciemne.
Szyby jednego serca nigdy nie są jednakowe: różnią się szerokością albo barwą, jedna lub dwie są przygaszone, ciemne albo z roletą.
| Dom | Serce |
|---|---|
| w67499277 Arkada z oranżerią | szyby 2,1 m w miodzie i kremie, jedna różowa, jedna cyjanowa, brudne kwatery, dwie osoby i rośliny; niżej dwa słabsze łuki; szyld 薬局 na stelażu na prawo od szyb |
| r1156579 Arkada z tarasem | pięć z sześciu łuków, każdy w innym odcieniu (jeden cyjanowy), trzy osoby |
| w67499276 Warsztat | przeszklona hala: trzy pola, jedno z roletą, dwie osoby i wóz; szedy nad nią słabsze; suwnica przy prawej krawędzi, poza szybami |
| w67499274 Gołębnik | galeryjka z trzema ciepłymi łukami, boki po dwa; mała latarenka w akcencie |
| w66330644 Akwedukt | sala za bocznymi łukami jest najjaśniejsza; witraż ciemny z bursztynowym środkiem, neon 0,4; łuk za karpiem ciemny |
| w66330638 Kapsuły | 4 z 9 od ulicy (trzy ciepłe, jedna różowa), w środku prycza, półka, lampa, w dwóch osoba; pozostałe odbijają niebo |
| w67499280 Nawis | osiem kwater najwyższego piętra (wysokość 1,74 m), dwie ciemne, jedna cyjanowa, i CEBULARZ; niżej tylko klatka schodowa, gasnąca ku dołowi |
| w67499278 Jarzmo, **ciche** | zimny rąbek, czerwone światło masztu, lampa pod blokiem, na boku od kliniki reklama z atlasu 4,6 × 2,5 m |
| w67498760 Wodociąg, **cichy** | zimny rąbek pomostu, poręczy i zbiorników, dwie lampy pod pomostem |

## Zakres
W tym PR: dziewięć domów za `?look=elewacje`. `stackTiers`, `planTiers` i dzisiejszy wygląd bez parametru zostają nietknięte.
Poza zakresem: reszta miasta (tabela z generatora, wersja średnia na 500 domach, włączenie domyślne), karp P4, zacieki (P3a-3), wejście gracza pod nadbudowę.
Bez zmian w core, sim, zapisie, złotym hashu i budżetach. Tekst dla gracza nie powstaje, atlas reklam bez nowych pól.

## Start i kolizje
- **Stan 24.12:** P3a-2 (#2062) i P1 (#2039 i dalsze) są w main. Gałąź `feat/adr0143-p3b-nadbudowy`, worktree /home/user/SpinalTap/.claude/worktrees/nadbudowy od origin/main. Telefon ogranicza procesor (ADR-0079, pomiar 24.12): żadnych nowych wywołań rysowania, podaj ich liczbę przed i po na kadrach z ulicy.
- Z oceny P3a-2: kolor linii nadbudów za Koi ma nie zlewać się ze szczytem Koi; kurtyny neonów w `canyon-signs.ts` skrócić o ok. 2 m tam, gdzie zasłaniają korony (tylko z parametrem); na końcu powtórzyć kadry koron z 50 m na wschód i zachód (kamery w scratchpadzie pm/p3a2).
- W toku u innych: cień (npr/moon-shadow.ts, shadow-maps.ts), klipy postaci, `?koszt=miasto`. Nie ruszaj.
- PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0143-p3b.md bez nagłówka z tytułem; arkusze w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/p3b/.
- **P3a-2** (`crown.ts`, `story.ts`, `plan-far.ts`; te same `cell-plan.ts`, `cell-builder.ts` i dach): zacznij po jego scaleniu. Po rozpoczęciu sprawdź: ile miejsca zajmuje szczyt Koi za gzymsem (nadbudowa zaczyna się 3 m za licem) i czy attyka albo grzebień nie wchodzą w pomosty (Arkada +0,35 m, Wodociąg +0,93 m przed lico na wysokości od 0,95 m i 2,9 m nad dachem).
- **P1** (gałąź `feat/adr0143-pelna-moc`: `npr/*`, `city-look.ts`, `boot-params.ts`, `skyline*.ts`): wspólnych plików brak, jeśli nie dodasz pola do `CityLook`. Użyj istniejącego `facades`. Shader bez zmian. Obraz docelowy zakłada wieże P1 (`?look=wieze`): zrzuty rób z oboma parametrami. Przed oddaniem scal main i powtórz zrzuty, bo P1 zmienia światło.
- **P1b** (mrok) zmienia paletę: barwy licz ze wzoru w kroku 1, nie z pikseli. Do właściciela P1b należą dwie rzeczy, których tu nie ruszasz: łuna nad horyzontem (szkic zakłada × 1,7; `N-*` w `kadry4` pokazuje obraz bez niej) i ciemniejsze piętra kamienic. Gdy P1b ich nie wprowadzi, napisz to w raporcie jako powód słabszej głębi od strony północnej.
- **P4** (karp): środek karpia przesunięty o 0,9 m w lewo, żeby prawy łuk sali był odsłonięty. Jeśli P4 ma już inne miejsce, zgłoś to, nie przestawiaj.
- Worktree innych agentów są nietykalne.

## Kroki (osobne commity)

### 1. Rama, części i tabela
Nowy katalog `packages/engine/src/renderer/mapcity/superstructure/`:
- `frame.ts`: `superFrame(f)` z frontu (`isFront` z `facade2077/assigned.ts`, najdłuższy taki front). Układ u, v, w; zapis do `MeshSink`; wycinanie tylnych ścian, których nikt nie widzi.
- `load.ts`: rejestr nośny. Element `{ kind, triangles }` i warstwa `{ u0, u1, w0, w1, v0, v1 }`. Rejestr zapisuje tylko test, w grze nic nie kosztuje.
- `parts.ts`: cokół, słup, rygiel, wspornik, pomost, balustrada, linia neonu, drabina, rury, klimatyzator, maszt, zbiornik.
- `glow.ts`:
  - szyba serca przez `DRESS_FLAG.lit`, barwa na wierzchołkach (góra pełna, dół ok. 0,4–0,5), bo flaga nie ma natężenia;
  - szprosy, lampa (4 trójkąty), człowiek w trzech pozach (13), roślina;
  - ciemna szyba: gradient barw nieba bez świecenia;
  - poświata: w istniejącej siatce szyldów komórki, `MAP_SIGN_KIND.tube`, uv.y stałe 0,5, barwa × jasność w wierzchołku środka, 0 na obwodzie. Bez nowego wywołania rysowania. Sprawdź, że gaśnie w dzień razem z szyldami i że migotanie rurki jej nie rusza widocznie; jeśli rusza, zgłoś, nie dopisuj rodzaju w shaderze;
  - zimny rąbek: na krawędziach pasek 7 cm (2 trójkąty, `#7d93c4` × 0,34); na zbiornikach walec o promieniu + 5 cm ze ścianami odwróconymi do środka. Wymaga odrzucania tylnych ścian w materiale miasta (tak jest bez `doubleSided`, `npr/toon-material.ts`); jeśli przebieg tuszu rysuje tył, wyłącz tusz dla tych trójkątów;
  - lampa pod pomostem z plamą mieszczącą się między wspornikami i światłem na bokach wsporników.
  Rąbek ma dać 1–2 px bez poświaty obrazu: sprawdź to z bloomem P1.
- `assigned.ts`: tabela dziewięciu domów po `lookOfId` z powodem przy każdym; `superDesignOf(f)`. Akcent z `designOf(f)`, nie drugi raz wpisany.
- `colors.ts`: ściana = mix(tynk × 0,5; ton typu; waga typu), tony i wagi z `TON` w `typy2.mjs`; barwy serca: krem `#ffc862`, miód `#ff9338`, akcenty `#ff4fae` i `#58d4f5`.
Test `superstructure-table.test.ts`: dziewięć wpisów trafia w budynki miasta, każdy z `rise` w zakresie n typu; dwa stykające się obrysy (do 0,6 m) nie mają tego samego typu; każdy wpis ma `heart` (nazwa) albo `quiet`, sercowych co najmniej 5, cichych co najmniej 2.

### 2. Kontrole przed bryłami
`packages/engine/test/superstructure-load.ts` (pomocnik) i `superstructure.test.ts`. Przenieś kontrolę z `szkic4/licz2.mjs`: próbki co 0,4 m pod warstwą, pion 0,1 m, podpora do 1,6 m w poziomie, droga do dachu, rozpiętość belki do 8,1 m (kratownice do 20 m).
**Dodaj to, czego szkic nie łapie:** wolny koniec belki (rygla, dźwigara, siodła) dłuższy niż 1,2 m wymaga wspornika albo zastrzału, który dotyka jej w zewnętrznej połowie wysięgu. W Nawisie każda krawędź piętra ma cztery zastrzały.
Na sztucznych bryłach: przypadek tuż poniżej i tuż powyżej każdego progu.

### 3. Typy wpasowane
`types/arkada.ts`, `types/golebnik.ts`, `types/warsztat.ts`, `types/kapsuly.ts`. Każdy: `draw(frame, level)` dla `full`, `medium`, `far` oraz `envelope` z `adWall` i `roofPad` (albo null). Testy z kroku 2 na dziewięciu domach i na domach skrajnych z `KATALOG` w `typy2.mjs`, wersje pełna i średnia. Serce jest częścią typu, w każdym poziomie: w wersji średniej 1–3 płaskie szyby, bez ludzi, w tym samym miejscu. Szyby oranżerii stoją 1,15 m za licem, jej pomost kończy się 0,5 m za licem, inaczej z chodnika widać tylko połać. Gołębnik i Warsztat: łuki i szyby także na bokach, które widać z sąsiednich dachów.

### 4. Typy przytłaczające
`types/nawis.ts`, `types/jarzmo.ts`, `types/akwedukt.ts`, `types/wodociag.ts`. Pilnuj:
- Nawis: nachylenie zastrzału równe nachyleniu krawędzi pięter, podciąg pod każdym piętrem, czoło +0,95 m. Rąbek wzdłuż dachu, krawędzi czoła i dwóch skrajnych zastrzałów.
- Jarzmo: pod blokiem co najmniej 3 m; przy bloku szerszym niż 8 m trzeci rząd prętów. Okna bloku ciemne; reklama na boku `adWall` od strony kliniki, w atlasie istniejące pole; rąbek na ryglu, na krawędziach bloku i słupach.
- Akwedukt: latarnia R 2,6 m wychodzi od -3,0 do +0,83 m; karp (ok. 6,4 m) mieści się pod nią, przed ciemnym łukiem. Sala świeci tylko za łukami bocznymi.
- Wodociąg: na w67498760 dwa zbiorniki i miejsce na talerz. Rąbek na bokach pomostu, poręczy i na zbiornikach (odwrócona powłoka). Lampa pod każdym zbiornikiem, plama między jego wspornikami. Poświata na dachu nie wychodzi za obrys (w szkicu najmniejszy dom przekracza go o 2 cm).

### 5. Wpięcie
- `superstructure/index.ts`: `planNearSuper(sink, f, level, place)`, `planFarSuper(sink, f)`, `superEnvelope(f)`.
- `cell-plan.ts`: w `planNearFrames` (gałąź `front !== undefined`) i `planFarSolids` (`facades`) dom z tabeli idzie do nowych funkcji zamiast `planNearVertical` i `planFarVertical`. `lite` = wersja średnia, inaczej pełna.
- `canyon-signs.ts`: `planCanyonSigns(..., facades)` i `stackAd` biorą `adWall`, gdy dom jest w tabeli. Losowania w tej samej kolejności, więc reklamy innych domów się nie zmieniają. `cell-builder.ts:131` podaje `facades`.
- Talerz i sprzęt: `roofPad` zamiast ostatniej warstwy, `place` z `out == streetSide`. Akwedukt i Jarzmo bez `roofPad`. Klinika dostaje szyld 薬局 (pole 6 `AD_BANNERS`), nie ma pionowego LUBLIN 2077.
Test w `facade2077-cell.test.ts`: komórka kliniki z `facades` i bez.

### 6. Obraz
Migawka `e2e/npr-perf.spec.ts` z `?look=elewacje` obejrzana przed commitem, plik w `changelog.d/`. Zrzuty przed i po: kamery wizji `prog` i `dachy`; wszystkie kadry `P-*` ze `szkic4/kadry.json` (w tym `gA` obrócony tak, żeby Gołębnik był cały, oraz dachy `dachA` i `dachC`), dla „przed” te same kamery; dzień i noc, w nocy obok wiersz ze wzorem w tej samej skali, podpisy poza obrazem; sylwetki z 20 i 50 m.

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
| jedno serce na dom, co najmniej 5 sercowych i 2 ciche | 5 i 4; 2 i 1 | usunięcie serca w każdym typie; zapalenie zwykłego okna |
| szyby jednego serca: co najmniej 2 różne barwy i najwyżej 5 jednakowych obok siebie | 5 i 6 | jedna barwa dla wszystkich szyb |
| pole świecące domu, m² z geometrii: ciche do 5% pola frontu | 4,9 i 5,1 | × 0,5; × 3 |
| zakresy n i W × D typów | po obu stronach każdej granicy | × 0,5; × 3 |

Mutacje konstrukcji (każda ma zapalić test): usunięcie całego rodzaju elementów nośnych w każdym typie; usunięcie jednego zastrzału Nawisu; usunięcie pary wielkich wsporników Akweduktu; skrócenie prętów Jarzma o 0,3 m; przesunięcie zastrzałów Nawisu o 0,5 m w głąb. Usunięcie jednej z kilku nóg może przejść tylko wtedy, gdy reszta spełnia progi; wypisz takie przypadki w raporcie.
Istniejące testy `vertical-plan`, `roof-dish`, `map-city`, `city-props`, `sign-room` zostają bez zmiany asercji. Zmienią się dopiero przy włączeniu na całe miasto: narożnik warstwy w obrysie, wielokrotność 3 m, `top == rise`, talerz na ostatniej warstwie, płaski taras pod warstwami.
Na końcu `pnpm mutate --auto-progi --base origin/main` i raz `GATES_TSC_JOBS=2 pnpm gates`. Bez `pnpm typecheck`.

## Warunki przyjęcia
1. Podpora: 0 próbek bez podpory i 0 elementów bez drogi do dachu, dziewięć domów i domy skrajne, wersje pełna i średnia (szkic z sercami: też 0).
2. Linia frontu równoległa do ściany ulicy (do 0,5°), środek na osi frontu albo osi okien (do 0,36 m w Ramenie, gdzie indziej do 0,1 m). Rogowe Jarzmo liczy się do swojego frontu.
3. Piętro wyżej równe albo węższe; wyjątki tylko nazwane: Nawis, Jarzmo, latarnia Akweduktu, wysunięta kapsuła, pomosty.
4. W obrysie poza wysięgiem do 0,95 m ku ulicy, zawsze wyżej niż 2,9 m nad chodnikiem. Ponad `rise` tylko maszty i małe zbiorniki. 5 m od zabytków.
5. Dwa materiały i jeden akcent na dom; sąsiedzi bez powtórek.
6. Trójkąty, suma dziewięciu: pełna do 8 500 (szkic 8 470: brak zapasu), dom do 1 400 (Akwedukt 1 388, Wodociąg 1 218); średnia do 145 na dom (913, najcięższy Akwedukt 145, równo z limitem); daleka do 70 na dom (317). Bez nowych wywołań rysowania.
7. Trzy budżety zmierzone i podane w raporcie: test miasta (bez zmian przy wyłączonym parametrze), komórka 2:-1 z parametrem (szacunek +16 tys. wierzchołków), klatka phone-low z parametrem poniżej 1,47 mln trójkątów. Limitów nie podnosisz. Gdy komórka albo klatka się nie mieści, najpierw balustrady (1 440 z 8 470).
8. Noc. Mierz `szkic4/pomiar.py`: kadr 1280 × 720, świeci piksel, którego najjaśniejszy kanał przekracza 130, maska nadbudów z osobnego zrzutu. Widełki ustalono ze wzoru; dolny próg 8% leży poniżej wzoru (13%), bo z naszego chodnika serca widać stromo od dołu.

   | Miara | Wzór | Szkic | Warunek |
   |---|---|---|---|
   | pole świecące domu z sercem, najlepszy kadr z chodnika | 13–48% | 9–32%, 7 domów | 8–35%, co najmniej 5 z 9 domów |
   | pole świecące domu cichego, najlepszy kadr | nie ma | 2,9–3,8% | do 5%, co najmniej 2 domy |
   | trzy największe plamy w świetle domu | 81–100% | 77–100%, Arkada z tarasem 63% | co najmniej 75%, Arkada z tarasem 60% |
   | nadbudowy w kadrze, średnio 14 kadrów z ulicy | 1,3% | 0,97% | 0,7–1,5% |
   | mediana jasności ścian nadbudów w kadrze | 31 | 18–33 | do 35 |
   | barwy | 67–97% ciepłych, 0–2 akcenty | 78–98%, Gołębnik 56% | ciepłe co najmniej 50%, najwyżej 2 akcenty na dom |

   Kadry z dachu: dom do 35% pola (szkic: Gołębnik 18% w `dachA`, klinika 28% w `dachC`). Żadnego rzędu małych jednakowych okien. Obejrzyj wynik obok wzoru: liczby nie zastępują oceny. Gdy serce wychodzi za małe, powiększ szybę, nie rozświetlaj ścian.
8a. Sylwetka nocą (`szkic4/rabek4.py`): krawędź jaśniejsza od nieba o co najmniej 12 na obwodzie Nawisu i Wodociągu co najmniej 75% (szkic 86 i 92%), Jarzma co najmniej 60% (szkic 72%). Sprawdź też przy najciemniejszym niebie z pogody w grze.
9. Bez parametru 0 różnych pikseli.
10. Warstwy: co najmniej 5 z 6 w kadrze ulicy z uniesionym wzrokiem (`gA`, `gB`) i w kadrze dachu (`dachC`). **Kadr `dachy` ma w szkicu 4 z 6**; w grze sprawdź kable i gzyms, a jeśli dalej 4, zgłoś to; świateł poza sercami nie dokładaj. Kable nie zasłaniają CEBULARZA, karpia, świecących kapsuł ani okna latarni w `gB` i `gE`; szkic ma zdjęte dwa umowne kable, w grze sprawdź prawdziwe.
11. Niezależny oceniający: z 20 i 50 m w czerni odróżnia co najmniej 6 z 9 domów i żadnego nie nazywa „stosem pudeł”; głębia i sylwetka wobec wizji co najmniej 7/10.
12. Pliki do 500 linii, funkcje do 120.

## Raport
Do 2500 znaków: commity, dowód (test pada bez zmiany), trzy budżety, wyniki mutacji, tabela z warunku 8 zmierzona w grze i jedno zdanie, co jest gorsze niż we wzorze, czego nie sprawdzono (telefon, deszcz, układ z karpiem P4, łuna P1b).
