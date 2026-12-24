## Co widać
- **Kopnięcie ze sprintu:** graczka wbija kolano („Knee Kick Lead”), druga noga biegnie dalej.
- **Kopnięcie z powietrza:** wyprostowana noga („Flying Kick”).
- **Ciężki cios** (przytrzymany przycisk): podbródkowy („Knee Jabs To Uppercut”).
- **Unik przy gardzie:** schylenie i krok w bok („Dodging”), w lewo odbity.
- **NPC** kopie z miejsca („Roundhouse Kick”), strzelec bez naboi z bronią w rękach.
- **FPP:** kolano wchodzi z lewego dolnego rogu, najwyżej do ćwierci kadru, z golenią i skarpetą pod nim; w kopnięciu z powietrza widać stopę; podbródkowy idzie od dołu, unik obniża oko o 16 cm.
- **Seki ma szorty pod spódnicą.** Wysokie kopnięcie otwiera spódnicę z przodu i od dołu; przed zmianą odsłaniało bieliznę.
- Lewa dłoń w bójce jest zaciśnięta (wcześniej otwarta).

## Jak
- Kontrakt: `MeleeSwing.move`, efekt `melee.move`, `Transform.moves { roll, dodge { t, side }, blow }`. `roll` z ADR-0126 przeszedł do tego pola, więc `Transform` ma 27 pól, tyle co na main. Wszystkie trzy powstają ze stanu, który już jest w zapisie: `SAVE_SCHEMA_VERSION` i złoty hash bez zmian.
- Chwila trafienia jest zmierzona z klipu i trafia w koniec zamachu symulacji do jednej klatki gry (1/60 s), także przy zamachu NPC 0,45 s.
- Obraz ciosu kończy się razem z ciosem w symulacji: `moves.blow` mówi, czy cios trwa. Wcześniej rozmowa i schowanie broni kasowały cios, a obraz grał do końca, do 0,95 s.
- Miejsce, w którym noga w widoku z oczu jest odcięta od figury, zostaje pod kadrem od pionowego telefonu przez 4:3 do 32:9. Przy okazji zniknęła dziura w udzie, widoczna przy kolanie na 4:3.
- Niższa stopa stoi na podłożu (sam klip uniku stawiał ją ok. 4,5 cm pod nim), a w uniku stopy robią krok, bo klip schyla się w miejscu.
- Tablice klipów: 1 245 353 → 1 276 384 B (+31,0 KB przy budżecie 80 KB). Licencja i źródło jak dotychczasowe klipy Mixamo (`tools/animations/manifest.json`), FBX nie ma w repozytorium.
- Szorty (`model-shorts.ts`, pole `shorts` w `models/manifest.json`) to trójkąty jej własnych bioder i ud, 3 mm nad skórą, w materiale spódnicy. Bez nowego pliku, jedna siatka więcej na postać.

## Odległość przy trafieniu (sprint, do powierzchni ciała celu)
| Kopnięcie zaczęte od środka celu | Kolano |
|---|---|
| do 2,5 m | dochodzi, 0,21 m za powierzchnią |
| 3 m | brakuje 0,15 m |
| 3,5 m | brakuje 0,65 m |
| granica zasięgu 1,9 m | brakuje 1,31 m (stopie w kopnięciu z powietrza 0,95 m) |

Zasięg bez zmian, decyzja w 4b2b.

## Testy
- `packages/app/test/melee-blow-ends.test.ts`: tabela przyczyn końca ciosu, 11 u niej (w zamachu i po trafieniu) i 7 u przeciwnika.
- `packages/app/test/melee-moves-picture.test.ts`: symulacja, zdarzenie, prezenter, renderer, poza figury; każdy ruch gra swój klip.
- `packages/engine/test/move-clips.test.ts`, `packages/engine/test/fpp-kick.test.ts`, `packages/engine/test/model-shorts.test.ts`, `packages/sim/test/melee-picture.test.ts`.
- Mutacje: `docs/mutacje/adr0125-4b2a.json`: 89 mutacji, wszystkie zgodne z oczekiwaniem (jedna w powtórce, po zaostrzeniu progu w teście). Dowód: testy ścieżki gry padają na plikach z `main` i przechodzą ze zmianą.

## Wygląd
Obejrzane z boku, z przodu, z niskiej kamery i z oczu (16:10, 4:3, pion 9:16) w lekkiej scenie z prawdziwym rendererem i modelami; widok z boku także w grze, ale przed dodaniem szortów. Żaden spec e2e z repozytorium nie był puszczany lokalnie, sprawdza je CI. Do obejrzenia przez człowieka: kopnięcie w FPP na telefonie.

## Poza etapem
Osiłek, zaczepka i klipy zwykłych ciosów NPC („Boxing”, „Fist Fight A”) to etap 4b2b.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
