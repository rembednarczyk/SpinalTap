# ADR-0145 etap 5d: tułów i ręce w kucki
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). ADR: docs/adr/0145-*.md. Poprzednik: S/brief-0145-5a.md (nogi w kucki; gałąź feat/adr0145-5a-kucanie albo main, gdy już scalona).

## Decyzja użytkownika (02.01)
„Czy przy nowym kucaniu tors jest dalej sztywny?”, po wyjaśnieniu i propozycji: „Tak, dodaj tułów i ręce w kucki zaraz po nogach”. To zgoda na zmianę ruchu rąk i tułowia w kucki. Film idzie do użytkownika przed wejściem do gry.

## Stan
W kucki nogi i biodra idą z ośmiu klipów `walk crouching …` i z `crouching turn 90`, a tułów stoi pionowo i sztywno (klip pochyla go o ok. 30 stopni), ręce w chodzie wiszą nieruchomo i w krokach na boki i na skos dłoń nachodzi na udo i kieszeń. W klęku bez broni ręce trzymają niewidoczną broń.

## Zakres
1. Kręgosłup, klatka i barki z tych samych klipów co nogi: pochylenie, skręt i praca z krokiem w ośmiu kierunkach, przy obu tempach i w obrocie w miejscu. Ta sama faza co nogi, bez osobnego zegara. Przenoś to, co robi klip, zamiast dodawać stały kąt; zmierz klip, zanim zaczniesz.
2. Głowa i wzrok: tam, gdzie patrzy gracz albo NPC, szyja oddaje pochylenie. Widok z oczu bez kołysania ponad dzisiejsze.
3. Ręce puste: klipy są z karabinem, więc ich dłoni nie bierz. Łokcie ugięte 70-100 stopni, dłonie przed udami albo tuż nad nimi, ruch przeciwny do nóg o amplitudzie barku z klipu. Poszukaj najpierw w `/root/mixamo` klipu kucania bez broni; jeśli jest lepszy, użyj go i napisz to.
4. Klęk bez broni: dłonie odpoczywają (przedramię na kolanie albo luźno przy udzie), nie trzymają powietrza. Palce jak w spoczynku.
5. Z bronią: krótka broń, ostrze i długa broń zostają w dłoni w tej samej odległości od chwytu co dziś. Przy celowaniu i strzale lufa jest na celu jak dziś, tułów pochyla się tylko tyle, ile to dopuszcza. Broń opuszczona w chodzie nie wchodzi w udo ani w ziemię.
6. Przejścia: kucnięcie i wstanie w dzisiejszym czasie, zatrzymanie, zmiana kierunku w pół kroku, celowanie i puszczenie, osłona, unik, lądowanie w kucki, cios i kopnięcie z kucania, chwyt od tyłu, przeszukanie i rozmowa. Nic nie skacze między klatkami.
7. Seki i NPC, którzy kucają. Lekko ranna i w pełni utykająca: jak dziś, tylko bez skoku.
Poza zakresem: nogi i stopy, prędkości, wysokość oczu i kuca w symulacji, wykrywanie, złote ślady, modele.

## Przyjęcie
- Kąt tułowia i jego zmiana w cyklu: najwyżej 5 stopni różnicy wobec klipu, tabela osiem kierunków i obrót (klip | dziś | nowe).
- Bark, łokieć, dłoń i głowa najwyżej 0,6 cm na klatkę ponad ruch z chodu, zmiana prędkości do 1,5 cm na klatkę przy 60 kl./s; sprawdź też 30 kl./s.
- Dłoń i przedramię poza tułowiem, udem, kieszenią i kaburą (do 1 cm w ubraniu); kurtka z przodu nie wchodzi w udo bardziej niż dziś, tył kurtki nie odsłania dziury nad pasem.
- Stopy: poślizg i wysokość dokładnie takie jak przed zmianą.
- Koszt na postać w µs.

## Film
`S/pm/kucanie-gora/film{N}.mp4`: trzy kolumny dziś (sama nowa dolna połowa) | nowe | szkielet klipu, gdy film trzech kolumn to umie (`tools/animations/src/porownaj/film/film.ts`), inaczej dwie. Z boku i z 3/4, kamera na wysokości klatki albo wyżej: osiem kierunków, zmiana w pół kroku, obrót 20, 90 i 180, klęk bez broni 3 s, kucnięcie i wstanie, celowanie w chodzie, ostrze w dłoni, strażnik. Raz w tempie gry, trudne miejsca 4 razy wolniej. Arkusz klatek `ark{N}.png`.

## Dane, licencja, kolizje
Tablice klipów osobnym plikiem `*.generated.ts` (NOT_BAKED) i w manifeście `tools/animations`; FBX, klatki i X Bot nie wchodzą do repo, na GitHub, do PR-a ani do kopii. Równolegle: 5b upadki (`death-clips`, `knockdown`), E14j dobycie (`stowage`, `carry-fit`, ręka do kabury). `body-pose.ts` i `cut-blow.ts` są blisko limitu 500 linii: nowy kod w osobnych plikach. Jedna przeglądarka naraz, VITEST_MAX_WORKERS=1, dysku ok. 5 GB.

## Klipy bez broni od użytkownika (02.01, `/root/mixamo/crouch`, Dysk `locomotion/crouch`)
Mają pierwszeństwo przed klipami z karabinem dla tułowia i rąk, gdy dłonie są puste. Pomiar X Bota:
| klip | czas | tempo | biodra | tułów od pionu | łokieć | dłonie |
|---|---|---|---|---|---|---|
| Crouched Walking | 1,03 s | 1,42 m/s | 0,81-0,93 m | 35-39 st. | 97-125 st. | 0,76-0,93 m nad ziemią, rozstaw 0,66-0,85 m |
| Crouched Sneaking Left / Right | 1,27 / 1,10 s | 1,06 / 1,13 m/s | 0,70-0,77 m | 22-33 st. | 129-162 st. | rozstaw 1,04-1,14 m, ręce szeroko |
| Crouching Idle | 2,50 s | stoi | 0,49 m, głowa 0,78 m | 55 st. | 96-135 st. | 0,20-0,35 m, tuż nad ziemią |
| Standing To Crouched | 0,63 s | do pozy jak w Crouching Idle | 0,98 → 0,50 m | 6-59 st. | 78-140 st. | |
- Nogi i wysokość bioder zostają z 5a (0,70-0,74 m). Z `Crouched Walking` bierz tułów, barki i ręce względem bioder, fazą kroku zgraną z nogami.
- Na boki ręce z klipów skradania są bardzo szeroko; zbliż je do szerokości chodu, jeśli wchodzą w ściany albo wyglądają jak balansowanie na linie.
- Do tyłu klipu bez broni nie ma: ruch rąk z chodu do przodu w odwróconej fazie, pochylenie z klipu z karabinem `walk crouching backward`. Skosy mieszaj.
- `Crouching Idle` jest o wiele niższy niż kucanie w grze (wysokość oczu zostaje), więc nie przenoś go wprost; może dać układ rąk. Podstawą bezruchu zostaje dzisiejszy klęk z odpoczywającymi dłońmi.

## Przy okazji z 5a
Puszczenie gałki w środku kroku w kucki w lewo: 2 z 272 zatrzymań mają skok kolana do 8,5 cm na klatkę (7 innych do 5,3, cel 5). Jeśli dasz radę bez zmiany reszty nóg, sprowadź do 5 cm; jeśli nie, zostaw i napisz.
