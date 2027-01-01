# ADR-0143, fragment, porcja 2 (F2): mokry bruk i mgła wzorcowej ulicy
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Worktree /home/user/SpinalTap/.claude/worktrees/bruk, gałąź feat/adr0143-fragment-bruk od origin/main. Praca CIĘŻKA, przeglądarka i buildy przez /home/user/bin/seki-heavy z timeout w środku.
Źródła: docs/plany/ocena-wzorcowej-ulicy.md (wiersz 4 tabeli, „Porcja 2”, „Czego nie robić”), docs/plany/karta-wizji.md, ADR-0143 (stan P1c i P1d-2b z listą braków). Wizja: S/wizja/shots/pelna-moc-{zdobienia,prog,mega}.png i szkice S/wizja/shots/mrok/. Kadry: S/fragment/lista.json. L to jasność 0-1 z wartości sRGB. Ocena z 31.12: mokra ulica 6,5, próg 8.

## Zacznij od pomiaru dzisiejszego main
Ocena powstała przed F1 (#2236: ciemniejsze szyby), F3 (#2234: szyldy), tańszymi oknami (#2245) i florą (#2238). Zmierz te same liczby na dzisiejszym main i zapisz obok starych. Cel już osiągnięty przez tamte zmiany zostaw w spokoju.

## Zakres (tylko pod `look=full` / `mokro` / `neony`; bez parametru 0 różnych pikseli)
1. **Kropki 2 na 2 i kratka na brzegach odbić** (koi x 270 y 690). Przypuszczalna przyczyna: cztery próbki w WET_MIX_FRAGMENT powielają jeden ciemny piksel z połowy rozdzielczości. Potwierdź, potem odrzucaj takie próbki albo bierz medianę. Dowód: liczba odosobnionych ciemnych grup 2 na 2 w kadrze przed i po oraz krótki film.
2. **Mokry kamień bez trafienia:** dim z 0,08 na ok. 0,16. Cel w prog: mediana bruku 0,17-0,20 (było 0,11, wizja 0,26), najwyżej 4 % pikseli bruku poniżej L 0,05 (było 13 %).
3. **Odbicia witryn:** clear z 1,45 na ok. 1,1. Cel przed kliniką: p90 bruku 0,36-0,40.
4. **Czarny pas pod ścianą** (przed Neon Koi L 0,05-0,09, w wizji 0,2-0,3): rozproszone światło witryny na kamieniu, siła 0,25-0,35, zanik na 4 m; under z 0,45 na 0,30.
5. **Fugi:** joint nie podnosić; gdy giną po zmianach, zejść do 0,2.
6. **Mgła na końcu deptaka:** ciepły bursztyn, światło mocniejsze o 20-25 % w pasie 40-90 m, 3 słupy pary szerokości 3,4-5,2 m. Na `low` mgła ma być lżejsza od dzisiejszej, nie cięższa (obietnica dla użytkownika: najpierw odchudzamy mgłę na telefonie).
7. **Testy zaległe:** szarość SIECI tylko w dzień (`shop-fronts.ts`), filarek bez świecenia (`toon-rooms.ts`, `facadeGlow`), kierunek światła frontu na bruku (`neon-sources.ts`), szprosy na bramie z daleka, wnęka zamkniętej bramy. Osobny commit, po przyjęciu obrazu.

## Decyzje użytkownika, których nie ruszasz
- Mrok 22.12 i 25.12: ulica zostaje ciemna, z widocznymi wyspami światła; gdy za ciemno, rozjaśnia się tylko podłogi. Udział pikseli L < 0,12 w zdobienia i prog spada najwyżej o 5 punktów. Zmierz też cienie przy klinice (ostatnio 34-37 % wobec 44 % w szkicu) i podaj liczbę.
- Akwarium, karp, mural, szyldy, liczba zapalonych okien, farba wyłączona.
- Żadnych nowych brył ani wywołań rysowania: budżet trójkątów telefonu jest wyczerpany.

## Kolizje
Nie ruszaj: `npr/toon-shader*.ts`, `npr/sheet-tones.ts`, `npr/line-art.ts` (gałąź cien2, czeka na decyzję), `renderer/character-*`, `renderer/model-*`, `renderer/clips/*` (wejście nowej Seki), `packages/sim`. Jeśli bez `toon-shader*` się nie da, zrób najmniejszą zmianę i napisz o tym w raporcie. Porcja 4 (tusz, fioletowe ściany, czerń) jest później.

## Obraz i dowód
- Próby przez `pnpm podglad`, dowód parami przez cli.ts z --ci (docs/agenci-kroki/zdjecia.md). Kadry w deszczu nocą: zdobienia, prog, mega, klinika, koi, ulica-wsch, ulica-zach; w dzień o 13:00: zdobienia, prog; zdobienia i koi na `low`; jedna ulica spoza fragmentu (Grodzka albo Lubartowska). Oglądaj całe kadry, nie sam bruk.
- Arkusz: wizja, przed, po w jednym rzędzie na kadr, podpisy po polsku. Bez materiałów użytkownika (/root/wzor-seki, /root/.claude/uploads): arkusze trafiają do publicznej kopii.
- Film 8-10 s marszu po deptaku w deszczu, obok siebie przed i po: migotanie odbić, kropek i pary.
- Koszt klatki bez karty na `low` i `high`, przed i po, z rozrzutem. Cel: `low` nie drożej niż dziś, `high` najwyżej +3 %. Czasu na karcie i telefonu nie zmierzysz, napisz to wprost.

## Runda 3: mocniejsze odbicia akwarium (decyzja użytkownika 1.01: „Wzmocnij odbicia akwarium przy Neon Koi”)
Stan wyjściowy: gałąź feat/adr0143-fragment-bruk, 73d7325da (PR #2256, wstrzymany). Poprawki po poprzedniej ocenie za mocno wygasiły akwarium w bruku.
Pomiar orkiestratora, kadr `prog`, 1280x720, wycinek x 330-830, y 600-718; turkus = B > 1,5 R, G > 1,4 R, nasycenie > 0,3:
| obraz | turkus o L > 0,35 | p90 L | najjaśniejsze 5% RGB |
|---|---|---|---|
| wizja | 19,7% | 0,60 | 127/186/195 |
| main | 23,8% | 0,70 | 44/232/248 |
| przyjęty 3dee1c137 | 24,3% | 0,71 | 62/233/247 |
| dziś 73d7325da | 9,7% | 0,55 | 134/190/204 |
1. **Cel:** turkus o L > 0,35 na 18-23% wycinka, p90 L 0,58-0,64, najjaśniejsze 5% w granicach ±15 od wizji. Zostaje barwa, wraca zasięg i siła. Kandydaci: `POND.street` (`gives` 0,8, `pale` 0,35), a dla samego akwarium łagodniejsze ciemne pasy (`bands.dark` 0,74 na 0,55) i `lit` (0,88 na 0,76). Pełne szyby akwarium w bruku mają być czytelne jako pionowe plamy jak w wizji, bez kropek i kratki.
2. Zmiana działa tylko na odbicie akwarium. Witryny, lampiony, latarnie, środek ulicy, mgła i para zostają jak w 73d7325da (różnica najwyżej 1%).
3. Telefon (`low`, kadr tel-koi) i widoki z boku (koi, ulica-wsch, ulica-zach): to samo akwarium też wyraźniejsze, bez przepalenia. Cień: L < 0,12 w prog nie spada poniżej 34,8% (limit 5 punktów od 39,8).
4. **Testy:** w `wet-trace.test.ts` przywróć progi z main (1 i 0,05), obniżone w tej gałęzi do 0,75 i 0,03; na luzowanie nie ma zgody. Jeżeli sam obraz ich nie dotyka, dziel wynik przez wkład smug (`strip`), jak sąsiednie testy, i sprawdź mutacją, że próg dalej coś łapie.
Arkusz ark3.png: wizja | main | 73d7325da | po, kadry prog, koi, ulica-wsch, ulica-zach, zdobienia, tel-koi, plus powiększenie kałuży przed Neon Koi i tabela jak wyżej. Krótki marsz przed akwarium (klatki) na migotanie.
