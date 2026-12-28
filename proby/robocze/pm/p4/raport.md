# P4: szkice karpia, patronki i akwarium

Arkusze: `szkice.png` (całość), `karp.png`, `patronka.png`, `akwarium.png`. Modele policzone w kodzie, wstawione do żywej gry i zdjęte jej kamerą (`?look=full,elewacje`, 22:00 w deszczu i 13:00). Repozytorium bez zmian. Źródła szkiców: `robocze/`.

| Wersja | Wymiary (szer. × wys., wysunięcie) | Trójkąty | Wierzchołki | Światło (limit 2% ściany) | Ruch (plan) |
|---|---|---|---|---|---|
| Karp A, blacha i neon | 11,4 × 6,2 m, 2,0 m | 1432 | 2708 | 3,6 m², 1,3% | ogon i płetwy |
| Karp B, sam neon | 11,6 × 6,2 m, 1,2 m | 1320 | 2640 | 5,3 m², 2,0% | dwa układy rurek ogona na zmianę |
| Karp C, hologram | 11,3 × 4,7 m, 1,9 m | 1376 | 2640 + projektor | projektor 0,1%, obraz ok. 23 m² (ok. 8%), półprzezroczysty | cały karp |
| Patronka A, płaskorzeźba | 2,5 × 5,4 m, 0,6 m | 1179 | 3165 | 0,9 m², 0,7% | nić, ściegi po kolei |
| Patronka B, hologram | 2,3 × 5,3 m, 1,1 m | 1190 | 2746 + projektor | projektor 0,3%, obraz ok. 7 m² (ok. 6%) | ręka z igłą |
| Akwarium, trzy okna | 11,8 × 2,9 m łącznie | 108 | nie liczono | 34 m², ok. 13%, w miejscu okien, które już świecą | ryby, bąble, smugi |

Ściana Koi ma ok. 270 m², ściana kliniki ok. 130 m². Wolne miejsce w mieście według ADR-0143: 32 830 wierzchołków. Karp A i patronka A razem to ok. 5,9 tys.

## Rekomendacja

- **Karp A.** Jako jedyny jest wyraźną bryłą z 10 i 40 m, w nocy i w dzień, i mieści się w limicie światła z zapasem. B ginie na tle nadbudówki, C przekracza 2%, jeśli liczyć cały obraz.
- **Patronka A.** Twarz i igła czytelne z 10 m, mało światła, dobrze wygląda też o 13:00. B lepiej widać z 40 m, ale przekracza limit światła, jeśli liczyć obraz, i prześwitują przez nią linie okien.
- **Akwarium: tak**, w trzech oknach, okno z roletą bez zmian. Drzwi wolne. Świeci słabiej niż dzisiejsze okna (średnia jasność 0,43 zamiast 0,76), więc odbicia na bruku są ciemniejsze o ok. połowę. Z ulicy nie widać już wnętrza baru.

## Do rozstrzygnięcia przy budowie

- Z 80 m z ulicy karpia i patronki prawie nie widać: zasłaniają ich lampiony, kurtyny neonów i mgła. Karpia widać z dachu naprzeciwko.
- Goły kabel i sznur lampionów przechodzą na widoku przed patronką. Trzeba je przewiesić.
- Kapliczka zasłania dwa okna kliniki (piętra 2 i 3).
- Z 10 m sznur lampionów przechodzi na widoku przed głową karpia, ale go nie dotyka.
- O 13:00 front Koi jest w cieniu, a barwy blachy w szkicu dziennym są rozjaśnione 1,5 raza.
- Nocą łuski karpia A i postać patronki A mają jasność ustawioną ręcznie, jakby świeciły na nie reflektorki. Tego światła nie ma w procentach.

## Sprawdzone

Próbki krawędzi siatek miasta co 8 cm przy karpiu i patronce: karp we wszystkich wersjach i patronka A stykają się tylko z dachem i ścianą, na których wiszą. Kable, latarnie i kurtyny ich nie przecinają. Patronka B dotyka czegoś przed ścianą na wysokości ok. 8 m, najpewniej gołego kabla (16 próbek).

## Nie sprawdzono

- ruchu: zdjęcia są nieruchome, animacja jest planem
- tras dronów w czasie (sprawdzona jedna chwila) i skanera
- wydajności i telefonu (render bez karty graficznej)
- widoku akwarium od środka baru
- wolnego miejsca w samej komórce mapy: podany jest zapas całego miasta
