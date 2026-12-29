# ADR-0143 P3a-3, część b: ściany nadbudów 2077 (płyty, rdza, kolory)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md, najpierw `docs/agenci-zasady.md`. Worktree /home/user/SpinalTap/.claude/worktrees/malunek-nadbudow, gałąź feat/adr0143-p3a3-nadbudowy z origin/main (392acacee: ściany centrum i dzielnic już są w main).
Wzór: S/wizja/shots/pelna-moc-{dachy,mega,zdobienia,prog}.png, liczby w docs/plany/karta-wizji.md, kod wizji S/wizja/src/variants/pelna-moc/{materialy,gl}.js. Plan: docs/plany/elewacje-2077.md. Przeczytaj w ADR-0143 zapisy P3b, P3b-2, P3a-3 (centrum i dzielnice).

## Cel
Nadbudowy nad kamienicami mają dziś gładkie, puste ściany. We wzorze widać blachę i beton złożone z płyt, szwy, nity, zacieki rdzy pod łączeniami, panele w kilku kolorach z karty. Obraz główny: `?look=full,elewacje` (noc w deszczu), bez farby.

## Zakres
1. **Płyty:** podział na płyty ze szwami dopasowany do bryły (pion i poziom wspólny na narożniku), 2-3 tony na bryłę, pojedyncze płyty wymienione na inny kolor z karty. Szew i nit bez migotania, gasną z odległością.
2. **Rdza i zacieki:** pod szwami, śrubami, krawędzią dachu i przy rurach, z ostrą krawędzią jak ubytki na ścianach domów. Bez szarych, chmurnych plam: użytkownik odrzucił brud jak sadza i plamy farby.
3. **Kolory:** z karty, nadbudowa odróżnia się od kamienicy pod nią w nocy i o 13:00. Rdza i płyta nie mogą zlać się z cegłą domu.
4. **Szyby serc w dzień** nie są brązowe (reszta G-2087). Inne resztki G-2087 tylko, gdy nie ruszasz geometrii; to, czego nie zrobisz, wypisz.
5. **Uwagi z trzeciej oceny P3b-2, tylko te w materiale:** Zbiorniki: gładkie normalne, szwy co 1,15 m, zacieki. Jarzmo: puste płyty dostają podział i skrzynki malunkiem. Rzeczy wymagające nowych brył (balkon, więcej okien, druga linia lamp, elementy na dachu) wypisz z ceną w trójkątach, nie buduj.

## Granice
- Bez nowych brył, tekstur i dodatkowych rysowań. Bez `elewacje` siatki i programy shadera bajt w bajt jak na main.
- Znak ściany w `uv2.y`: przeczytaj `npr/worn-mark.ts` (MURAL_MARK = 9, TOWN_WALL). W #2194 znak składany z sumy trafił w numer muralu i wyciął dziury w 185 attykach, a znak liczony na wierzchołek zrobił paski na oknach: jeden znak na całą powierzchnię, wolny numer, test na całym mieście z bliska, na telefonie i z daleka (wzór: `packages/engine/test/town-walls-city.test.ts`).
- Program shadera ściany jest wspólny: nowy malunek w osobnym pliku, dołączony jednym wywołaniem. `wall-wear.ts` ma 473 linie przy limicie 500.
- Limit światła 2 % ściany i budżety bez zmian. Zabytki bez zmian.

## Przyjęcie
Arkusz wzór | dziś | po: dachy, mega, zdobienia, prog, widok z kładki albo dachu, 13:00, telefon; zbliżenie z 3-5 m i z 50 m; krótki film marszu i obrotu dla migotania. Oceny: plyty_i_rdza, kolory, zgodnosc_z_wizja, najmniej 7. Koszt high, medium, low: pary przed i po. Kadry na żywo: S/podglad-zywo.md; serie zdjęć tylko na GitHubie: S/zdjecia-ci.md.

## Kolizje
`lzejsza` (npr/line-art, painted-ink, contact-shade, gpu-pacer), `mori-gra`, `ruch` i `klatki` (postacie, flota aut, meble ulic, podgląd menu): tych plików nie ruszaj.
Opis PR: S/pr-p3a3b.md (do 1500 znaków), wpis w changelog.d, zapis w ADR-0143.
