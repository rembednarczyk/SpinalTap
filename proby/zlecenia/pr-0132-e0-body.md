## Co się zmienia
- **G-493, magentowe piksele.** Teksel MASK z alfą poniżej 0,5 jest dziurą, z tintem i bez. Dotyczy wszystkich 7 plików VRM i kurtki techwear. Kolor, cień i bufor geometrii (z niego powstaje kreska) tną na jednym progu `CUT_EDGE` = 0,5; bez tego zostawał obrys i cień niewidocznej spódnicy. Osobny obrys kadłubem ma w Babylonie wpisane 0,4, ale żaden wpis manifestu go nie włącza.
- **Koszt wycięć.** Dziury ma 15 z 49 materiałów MASK i tył włosów. Reszta (tkaniny, włosy, buty) rysuje się jako pełna według listy `model-holes.ts`, którą test porównuje z tekselami każdego pliku gry.
- **G-2006, głębia.** `kaito.vrm` (8 wpisów obsady i pula tła) rysuje się z zapisem głębi: wracają włosy z przodu, tęczówki, koszula i kontur.
- **G-2005, sprężyny ciała.** Dzieci (pula `child`, wpisy z `"child": true`) i Seki mają ciało w pozie spoczynkowej. Włosy, ubranie i pozostali dorośli bez zmian.
- **Obsada.** Krawaty 20 mężczyzn w kolorze stroju albo roli, stałe włosy Tetsu, Hideo i Takumiego, fartuch Akane, kamizelka Tomo, Hina i Nao na `civilian.vrm`, `mori.vrm` poza pulą dzieci, wpis Archiwistki.
- **Włosy.** Kaito (także wpis `fixer`) szare, Koji ciemnobrązowe, decyzją użytkownika.
- **Nogi dzieci.** Każde dziecko (wpis `child` i pula `child`, na każdym pliku) ma nieprzezroczyste legginsy od talii do butów, w ciemnym odcieniu spódnicy. Shader maluje skórę poniżej talii pozy bazowej, więc nie ma nowej siatki, rysowania ani prześwitów w ruchu.
- **Sukienka `mori.vrm`** (Hana i tło). Wycięte panele mają granatową tkaninę zamiast dziur, a goła skóra między sukienką a pończochami ten sam kolor.
- **Fartuch i kamizelka** są cięte po linii (`clipPolygon` z G-870), bez zębów na brzegu.
- **Krawat mężczyzn z tła** ma kolor góry stroju, a przy własnej górze pliku granat. Muszki kobiet bez zmian.

## Do uwagi przy przeglądzie
- **Kontrakt:** `CAST_KEYS` w `packages/core/src/ports/cast.ts` dostał klucz `archivist` (sam dodatek, wymagany przez punkt 4 zlecenia).
- **Dłoń przebija spódnicę w chodzie.** Widać to na arkuszu ruchu u Hiny, Hany, Akane i Seki. Ramiona z klipów chodu wchodzą w tułów, tak samo na main. To animacja (ADR-0125), poza tym PR-em.
- Fartuch Akane przy siadaniu przecina spódnica z pliku, tak jak górę stroju u każdego na `civilian.vrm`.
- Test wariantów (`model-variants.test.ts`) oczekuje teraz pięciu materiałów więcej: krawat, brwi i trzy pasma włosów Kaito.

## Sprawdzone
- `pnpm dowod`: 7 z 7 „pada bez zmiany, przechodzi z nią”. Mutacje `docs/mutacje/adr0132-e0.json`: 54 z 54 padają (45 puszczone po ostatnich zmianach, 9 o fartuchu, kamizelce i krawatach w poprzedniej rundzie), progi w obie strony.
- Reguły GLSL (legginsy, podszewka, dziury w kolorze i cieniu, próg czerwieni) test uruchamia z prawdziwego źródła shadera (`toon-rules.ts`), a cień dwóch postaci w różnych pozach ma własne kości.
- `pnpm gates`: 7 z 7 zielone. Złoty hash i schemat zapisu bez zmian.
- Czas testów legginsów i radiowozów: 5-7,5 s na test lokalnie przed, najwyżej 2,6 s po, te same próbki i przypadki.
- Migawki NPR (`e2e/npr-perf.spec.ts`, 3 testy migawek): zielone, bez aktualizacji. Testy budżetu wydajności z tego speca zostają dla CI.
- Pliki dawców w pamięci (`donorFiles`): 6 przed, 6 po.
- Koszt klatki (czas CPU, SwiftShader, 6 osób z bliska, 4 przebiegi na przemian): main 673 ms, ten PR 681 ms (+1,1%). Przed listą dziur było +10,4% w pomiarze weryfikatora. Na prawdziwej karcie nie mierzone.
- Miasto: żaden plik GLB nie ma materiału MASK; drzewo przed Alchemią w pełnej grze wygląda tak samo.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
