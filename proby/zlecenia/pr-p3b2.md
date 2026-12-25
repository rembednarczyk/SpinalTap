Okna nadbudów przy klinice mają głębię jak okna fasad, ich mury widać nocą, a w głębi deptaku wiszą gęste kurtyny neonów z wizji. Całość jest za `?look=elewacje` (i w `?look=full,elewacje`). Bez parametru gra się nie zmienia.

Gałąź stoi na mroku (P1b), więc wchodzi po nim. Pliki mroku są bez zmian.

## Co widać
- **Okna nadbudów (G-2089):** szyba jest cofnięta o 16 cm. Widać jaśniejszą opaskę z kreską, jasny parapet, ościeże, ramę, szprosy z grubością i pokój za szybą. W każdej sali stoi jedna osoba blisko szyby.
- **Oranżeria:** pięć rzędów szyb do kalenicy, złote sterczyny, lampy w dwóch rzędach i kilka roślin zamiast gęstwiny.
- **Mury:** granat, śliwka, zgaszona zieleń i rdza z karty wizji, własna siła światła nadbudów w nocy. Widać gzymsy, słupki, szwy i nity. Mroku dla reszty miasta to nie zmienia.
- **Wodociąg i Jarzmo:** po dwa świecące wizjery w zbiorniku i trzy zapalone okna w wiszącym domu.
- **Kurtyny neonów (G-2086):** sześć stałych rzędów na deptaku, po trzy co 12-13 m, linka 9,4-9,8 m nad brukiem. Pręt co 0,45 m, krótki nad środkiem ulicy, długi przy ścianach, cztery barwy wizji na przemian.
- Telefon ma tę samą głębię szyb. Kurtyn na telefonie nie ma, tak jak dotąd.

## Jak to działa
- `npr/toon-panes.ts`: osobna funkcja `superPane` w tym samym materiale, a nie gałąź w `facadeRoom`. Fasada liczy okno z siatki ściany, a nadbudowa ma je zapisane w rogach wielokąta. Uzasadnienie jest w ADR-0143.
- Wnęka, opaska, rama, szprosy i balustrada powstają w shaderze, bez nowych wierzchołków.
- `mapcity/neon-curtain.ts`: stałe rzędy `CURTAIN_ROWS` i losowe kurtyny poza deptakiem. Pręt nie jest węższy niż 1,5 piksela, z tym słabszym światłem, więc nie miga.
- Drony niskich patroli omijają kurtyny tam, gdzie są narysowane.

## Pomiary
| | przed | po |
|---|---|---|
| trójkąty nadbudów z bliska (limit 8500) | 8378 | 8278 |
| trójkąty nadbudów na telefonie | 931 | 956 |
| najniższy pręt kurtyny nad ulicą, całe miasto | 0,6 m | 3,40 m |
| szczyty Koi i Fali zasłonięte kurtyną, 20 i 50 m | do 11,1% | 0% |
| skaczące piksele, 50 m od zachodu | 0,204% | 0,197% |
| mediana jasności murów Jarzma nocą (0-255) | 11 | 26 |

- **Paralaksa:** przy przesunięciu oka o 0,5 m tylna ściana przesuwa się względem ramy tak jak na fasadzie, z dokładnością do 7% (test po obu stronach progu).
- **Bez parametru:** siatki wszystkich 1229 budynków, na obu jakościach, mają ten sam skrót co przed poprawkami, a zmiany w shaderze są za `PANES` i `ROOMS`.

## Świadomie zostawione
- Odbicie prętów na bruku (P1c), światło neonów na ścianach kamienic (P1d-2), kreska i malunek kamienic (P3a-3).

## Sprawdzone
- `pnpm gates`: 7 z 7 zielone. Regresja szersza: 188 plików, 1442 testy, zielone.
- Dowód: testy szyb, światła i kurtyn padają bez zmiany i przechodzą z nią.
- Mutacje: 199 z `docs/mutacje/adr0143-p3b2.json` i 32 z auto-progów. Pięć ocalałych dostało testy, dwie są równoważne (znacznik pręta).
- Migawka `nadbudowy-2077.png` jest nowa i obejrzana.
- Szeroki kadr od zachodu ma więcej skaczących pikseli (0,434%, teraz 0,535%), bo ma więcej krawędzi. Na jednostkę krawędzi jest tak samo.
- Czas klatki po ostatnich poprawkach nie był mierzony.
- Nie sprawdzone: prawdziwa karta graficzna i prawdziwy telefon.

Zdjęcia porównawcze (wzór, przed, po): `pm/p3b2/ark.png` i `pm/p3b2/kurtyny.png` w scratchpadzie sesji.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
