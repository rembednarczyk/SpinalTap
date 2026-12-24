# Dziedziniec Bramy Krakowskiej: propozycja dla gry
Miary: `brama-krakowska-odczyt.md`, część „Wnętrze”. Rysunki (elewacje, przekrój, widok) są w kopii roboczej prób, `brama/zdjecia/`.
**Efekt dla gracza:** ciasny łuk, nagle niebo i drewno nad głową, brona, drugi łuk i dopiero Bramowa. Dziś to ciemny tunel 20 m.

## Co zmienia otwarcie dachu
- **Bryły:** r7224409 bez w676244919 (reguła G-079: `inner` od 20 m² otwarty, NMPT potwierdza niebo). Przepis: mury 4,4 m, ganki, filary, brona. Płaski dach na 10 m znika.
- **Kolizje:** `parts` z dziurą, dwa przejazdy zamiast jednego w `GATE_PASSAGES`: zachodni 2,9 m i pod wieżą 9,9 m. Filary przy wieży są bryłami. Brona wisi na 3,8 m, więc pod nią przejdzie gracz, AI i kamera.
- **Prześwit:** 3,9 m od zachodu, 4,65 m od Bramowej, na dziedzińcu niebo.
- **Światło i deszcz:** `roofOver` ma dawać deszcz między łukami, a sucho pod nimi i pod gankami. W dzień plama światła na płytach, nocą jedna lampa pod gankiem N.
- **Droga po dachach:** dziś można projektować przejście po płaskim dachu 10 m. Po otwarciu zostaje obejście gankami N i S albo skok 6 m. Sprawdzić, czy ktoś tamtędy chodzi (AI, robopsy).
- **Skaner Hebi:** `SCANNER_AT` 16,5 wypada dokładnie na łuku wieży, przy bronie. Zostaje, ale na nowej osi: ok. (473,5; −91,0). Pasy przejdą na ościeża tego łuku.
- **Latarnie:** pierwsza (467,1; −90,9) zawisłaby pół metra od ściany. Przenieść pod ganek N, ok. (467,5; −90,3). Druga zostaje pod wieżą, na nowym ościeżu.
- **Patrole:** oś ruchu przesuwa się do 2 m. Posterunek Hebi stoi od Bramowej i patrzy w wylot: policzyć od nowa punkt `mouth` i trasy tłumu.
- **Testy:** `brama-scene.test.ts` (kontener i wylot, dwie latarnie w jednym przejeździe, `inBuilding` skanera), `landmarks.test.ts` (sklepienie od wylotu do wylotu), `props.test.ts`, `ccby-street.test.ts`, stałe 6,45 i 26,55 m w `glitch-scan.test.ts`.
- **Zapisy:** pozycje gracza i ciał w przejeździe zostają wolne albo trafią w ścianę po przesunięciu osi: przy wczytaniu wypchnąć do najbliższego wolnego miejsca. Schemat bez zmian, jeśli identyfikatory brył kafla się nie przesuną. Do sprawdzenia testem; złoty hash może się zmienić.

## Koszt i etapy
| PR | co | trójkąty | wywołania |
|---|---|---|---|
| 1 | wysokości, oś, elewacje (bez dziedzińca) | +1,3 tys. | 0 |
| 2 | dziura, dwa przejazdy, mury, kolizje, deszcz, skaner, latarnie | +0,5 tys. | 0 |
| 3 | ganki, filary, brona, łańcuchy (tylko widok) | +3–4 tys. | 0–1 |
| 4 | pająk 2077, tablice, pulpit | +1,5 tys. | 0–1 |
| 5 | rysa, potem mur ze światła | wg projektu | 0–1 |

Szacunki, nie pomiar. Z dziedzińców G-079 brama powinna być pierwsza, bo leży na głównej trasie.

**Dopisane po niezależnej kontroli (24.12):**
- PR 2–4: pomiar trójkątów i wywołań przed i po wobec `tools/perf-budgets.json` i ADR-0079 (telefon ogranicza procesor), wersja daleka ganków i brony. Ganki, brona i pająk razem najwyżej 2 nowe wywołania.
- Przesunięcie osi zmienia też: `GATE_WALK` w `packages/sim/src/content/street-props.ts` (koniec na sztywno w (457; −95,6)), `packages/engine/src/renderer/mapcity/robodogs.ts`, `tools/osm-import/src/props-site.ts`, `packages/sim/test/map-passages.test.ts`, `tools/glitch-scan/test/passage-lanterns.ts`. Do tego nowa migawka `e2e/npr-perf.spec.ts`.
- Deszcz: `roofOver` w `packages/engine/src/renderer/mapcity/map-entries.ts` sprawdza tylko zewnętrzny pierścień budynku. Musi uwzględniać dziury (PR 2).

## Ganki dla Seki
**Decyzja użytkownika, 24.12: wariant B** (chodzony dolny poziom N z drabiną, osobny PR 6 po rysie). Kontener i skrytka Tetsu za południową przyporę, od strony deptaka (PR 1).

- **Wejście:** kosz z kratą na ścianie N (h 3,5–4,3) prosi się o drabinę techniczną; drugie z okna wieży na poziomie 7,2 m, na później. Skąd wchodzi się naprawdę, nie widać.
- **Miejsce:** podłoga 4,7 m, szerokość ok. 1,5 m, trzy boki. Między deskami widać przejazd.
- **Skradanie:** widok z góry na skaner i na patrol od Bramowej, ominięcie skanera bez hakowania, zejście za plecami posterunku. Skrzypiące deski jako koszt: szybki krok słychać na dole.
- **Ryzyko:** szczelina w podłodze i kamera pod niskim stropem (2,3 m).
- **Warianty:** A) ganki tylko do patrzenia (tanio, PR 3); B) chodzony dolny poziom N z drabiną (wybrany, osobny PR z testem skradania); C) wszystkie poziomy z wyjściem na blanki (drogo).

## Pająk 2077
Tarcza ze słomy Ø 2,8 m na h 4,2, sznury z papierowymi krążkami, gwiazdki i jeżyki ze słomy, papierowa kula na środku. Światło: ok. 20 ciepłych punktów w papierowych kulkach, bardzo słabe, jeden wspólny materiał świecący, bez nowych lamp. Bez reklam. Prawdziwa ozdoba jest sezonowa (na zdjęciach trzy różne), więc w grze może zmieniać się ze świętami.

## Rysa i mur ze światła
- Rysa na wieży zaczyna się nad blankami, więc z dziedzińca widać ją całą na niebie. To najlepszy kadr projektu: złoto nad drewnem i broną. Na łuk wieży i filary nie schodzi.
- Spoina w bruku biegnie nową osią przez dziedziniec i pod broną.
- Snopów muru z dziedzińca prawie nie widać, bo zasłaniają je ganki N. Tak ma zostać.

## Na później: wnętrze wieży
Muzeum z krętymi schodami: dusza Ø ok. 1,2 m, bieg ok. 1,1 m, promień 1,8 m (±20%), poziomy z okien od Bramowej: ok. 5,3, 8,6, 15, 19 m, wyjście na ganek zegara ok. 21,6 m. Lastryko, czarne pręty, zielona poręcz, odsłonięta cegła.
