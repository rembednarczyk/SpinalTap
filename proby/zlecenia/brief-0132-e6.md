# ADR-0132 E6: atlas Moriego, mniej materiałów, samogłoski, buty
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Źródło: `docs/adr/0132-…md`: punkt 10 „Kolor”, tabela „Wartości”, warunki E6. Worktree /home/user/SpinalTap/.claude/worktrees/mori-atlas, gałąź feat/adr0132-e6-atlas z origin/main (po scaleniu E3d). Praca CIĘŻKA. NAJPIERW obraz, domknięcie raz po przyjęciu.

## Stan po E4 (#2144)
Mori z części jednym poleceniem (`garmentbuild.py --cale`): 19 339 trójkątów (limit 20 000), 8 materiałów, 2,85 MB, wynik S/0132-e4/mori-po.vrm. W grze stoi stary `ganger.vrm`; nic z E6 nie wchodzi do gry, to robi E7.

## Zakres
1. **Najwyżej 5 materiałów i 1,6 MiB**, jeden atlas; ubrania zostają osobnymi warstwami (decyzja 24.12), dzielą atlas. Ostrość twarzy i napisów nie gorsza niż dziś z 1,2 m; jeśli limit bajtów wymaga mniejszej rozdzielczości, najpierw KTX2, potem pokaż porównanie, bez cichego zmniejszania do 512.
2. **Rzut rysunku na ubranie**: waga `max(0, n · d)^4`, test głębi, detal przycięty do 0,6-1,4; linie paneli, szwy i śruby w teksturze. Kolory Moriego: koszula #4c686c i #62807f, spodnie #4b546d (użytkownik, bez zmian).
3. **Miny**: `blink` i pięć samogłosek przez `readVrmExpressions`, bez rozciągania brwi i szpar w ustach.
4. **`dress.top`** zmienia kolor góry, skóra zostaje. Żaden kolor bazowy nie jest czarny (G-474).
5. **Buty, obiecane użytkownikowi przed E7**: długość 293 → 275-280 mm, zaokrąglony nosek (dziś 1322 z 1400 trójkątów na buty; zapas całości 661), podeszwa na podłodze w staniu.
6. Drobne z E4 i E3b: zakres twarzy w glTF myli się o 47,8 mm (`finish.head` nie woła `glb.limit`), odstający kołnierz, obrys okularów. Zostają bez poprawki, z wpisem: guma mankietu.

## Miary i obraz
Arkusz „dziś w grze | po E4 | po E6” w `podglad:postac` i w klinice (`podglad`), z 0,6, 1,2, 3 i 10 m, głowa, dłonie, buty, sześć min; film chodu do 10 s. Tabela: trójkąty, materiały, bajty, pamięć karty (gra trzyma tylko Base Color), przenikanie w klipach przy 30 i 60 klatkach. Dwa przebiegi dają te same bajty. Katalog S/0132-e6/.

## Domknięcie po przyjęciu obrazu
Testy na pliku z repo bez Blendera, mutacje docs/mutacje/adr0132-e6.json `--ci`, w tym przeżywające z E4 (pas UV szyi, `finish.compacted` bez occlusionTexture, cieniowanie szwów buta, „nogi” → „tors” w buty.json, górny brzeg buta, `glb.limit` w hands.py), bramki, ADR, S/pr-0132-e6.md, `--no-changelog`.

## Kolizje
29.12: `karp` (#2173 i dalej) i `patronka` (#2180) zmieniają `renderer/mapcity` i `npr`; `ciala2` (#2177) zmienia `renderer/character-*.ts` i `clips`; `radiowoz5` tylko `sim`. Tu zmiany w silniku tylko, gdy warunek ich wymaga. Tekstury KTX2 postaci są już w repo (`tools/mesh-tools/src/ktx2`), nie pisz drugiego kodera.
