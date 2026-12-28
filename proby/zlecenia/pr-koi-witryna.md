Pod `?look=full` trzy okna Neon Koi są akwarium z karpiami, a szyld NEON KOI z rurek neonu wisi nad oknami. To porcja P4 z ADR-0143. Rzeźba karpia, hologram i patronka idą w następnych.

**W zwykłej grze zmienia się miejsce szyldu.** Leży ono w danych gry (`interiors.ts`), więc bez `?look` ta sama stara tablica też wisi wyżej i jest dłuższa i niższa (7 × 0,72 m zamiast 6 × 1,2 m). Akwarium, nowy wygląd szyldu i tablica banku nad własnym oknem są opisane niżej.

## Co widać
- **Akwarium** w trzech oknach baru: siedem karpi na okno, zielsko, bąble. Czwarte okno, banku, jest bez zmian. Woda świeci w nocy i w dzień i nie zasłania jej roleta. Wnętrza baru z ulicy już nie widać.
- **Ryby stoją w pauzie**: idą zegarem postaci, który po #2161 w pauzie ma zero.
- **Z daleka** ruch jest pełny do 70 m, a od 120 m okno jest płaską turkusową wodą.
- **Szyld** ma litery i małego karpia w koralu i różu na blasze z łuską, środkiem nad drzwiami, między łukami nad oknami a parapetami piętra.
- **Tablica BANK POWSZEDNI** przesunęła się o 3,5 m, znad trzeciego okna baru nad okno banku. To reguła w `venue-plan.ts`, dane mapy są te same. Dotyczy też zwykłej gry.
- **Głośnik radia baru** wisi pod szyldem, więc podniósł się razem z nim z 2,12 na 4,38 m, także w zwykłej grze. Z 2 m słychać go ciszej (głośność 0,88 zamiast 1,00), z 4 m 0,58 zamiast 0,71, a od 8 m prawie bez zmian.
- Nad oknami biegną trzy całe łuki, bez wsporników gzymsu w środku.

## Do decyzji użytkownika: wersja szyldu
W grze jest **A, łuska** (`scales`). **B, fala** (`wave`), to zmiana jednej stałej, `KOI_SIGN` w `renderer/koi-sign.ts`. Obie są na arkuszu `/tmp/claude-0/s/999399459739/scratchpad/pm/koi1/ark1.png`, z karpiem A wstawionym ze szkicu.
Litery wersji B sięgają 5-6 cm ponad parapety pierwszego piętra i zachodzą ok. 5 cm na dół szyb. Wersja A kończy się 2 cm pod parapetami. Podpisy na arkuszu podają starszy pomiar jasności (okna 0,63 w nocy i 0,44 w dzień, bruk 0,14 i 0,16, dziś 0,21 i 0,28); obowiązują liczby z tabeli niżej.

## Pomiary
| | dziś | po |
|---|---|---|
| jasność szyb, zdjęcie 22:00 | 0,62 | 0,58 |
| odbicie na bruku, środkowe okno (cel co najmniej 0,15) | 0,19 | 0,15 |
| odbicie na bruku, prawe okno | 0,26 | 0,19 |
| odbicie na bruku, środkowe okno, `low` | 0,19 | 0,18 |

Shader policzony na procesorze, bez mgły i korekcji koloru, daje w trzech oknach 0,60, 0,61 i 0,62 w nocy oraz 0,40 w dzień.

| szyld | trójkąty | wierzchołki | rurki | z karpiem A (3,6 m²), limit 2% z 270 m² |
|---|---|---|---|---|
| A, łuska | 1534 | 3068 | 1,45 m² | 1,9% |
| B, fala | 1386 | 2772 | 1,73 m² | 2,0% (1,97) |

- Szyld to dwie własne siatki zamiast jednej, czyli jedno rysowanie więcej. Stoi poza siatką komórki mapy.
- Fronty komórki przy klinice: 35 701 → 35 769 wierzchołków, na `low` 5043 → 5063 (inny układ łuków i gzymsu na froncie Koi).
- Akwarium nie dokłada brył, tekstur ani przebiegów. Dokłada pracę shadera tylko na pikselach tych trzech okien, na `low` tak samo. **Czasu klatki nie mierzyłem.**

## Testy
- Nowe: `koi-pond.test.ts` (14) i `koi-sign.test.ts` (20). Na plikach z main padają, ze zmianą przechodzą (`pnpm dowod`).
- Mutacje `docs/mutacje/koi-witryna.json` z `--auto-progi`: 87 z 87 zgodnych, na maszynach GitHuba. Po weryfikacji doszło 14 (okna pięter, ruch karpi, materiały szyldu), puszczone osobno: 14 z 14. Pierwszy przebieg pokazał siedem niepilnowanych miejsc, a weryfikator trzy kolejne; wszystkie zamknięte testami.
- `pnpm gates`: siedem z siedmiu zielonych. Pierwszy bieg wykrył cykl importów `facade-frame` ↔ `koi-wall`, usunięty.
- Kształty rysunku (sylwetka karpia, gęstość bąbli i zielska, falowanie światła) nie mają własnych testów. Pilnuje ich tylko średnia jasność, barwa i to, że widać koralowe ryby. Kierunek i prędkość karpi (0,18-0,38 m/s, nosem do przodu) mają test.

Przy domykaniu wypadły z planu szyldu trzy strażniki, które nigdy nie działały. Siatka obu wersji jest ta sama co do 1e-15 m, a tekst shadera wody co do znaku, więc przyjęty obraz się nie zmienił. Nowych zdjęć nie robiłem.

## Nie sprawdzone
- telefon i komputer z prawdziwą kartą graficzną
- migawki e2e: szyld i tablica banku wiszą gdzie indziej także w zwykłym wyglądzie, więc kadry z frontem Koi mogą się różnić; pokaże to CI
- ryby przy bardzo skośnym patrzeniu: zawracają 0,8 m za brzegiem szyby, co wystarcza na wprost, a przy skosie głębsze mogą znikać w kadrze
