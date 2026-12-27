# P1d-2b: domknięcie światła neonów na bruku i w mgle (ADR-0143)
Zasady: S/brief-rules.md i „Tryb pracy od 26.12”. S=/tmp/claude-0/s/999399459739/scratchpad. Brief etapu: S/brief-0143-p1d.md (część P1d-2b, warunki i koszt).
Worktree /home/user/SpinalTap/.claude/worktrees/mgla, gałąź feat/adr0143-p1d2-mgla, stan 8f2255718.

## Decyzja użytkownika (27.12)
„domknąć światło na bruku w obecnej wersji i scalić je za ?look=full, a braki poprawić razem z mokrą ulicą”. Trzecia ocena obrazu dała: bruk 6, mgła 7, głębia 7, postacie 9, ruch 8, dzień 9, zgodność z wizją 6. Użytkownik widział arkusze i przyjął ten stan. **Obrazu nie poprawiasz.** Braki 1-10 z oceny idą do P1c.

## Co zrobić
1. Scal origin/main do gałęzi (od ostatniego scalenia weszły m.in. tańsza kreska #2117 i ręce #2114). Obraz po scaleniu ma być taki jak w 8f2255718: trzy kadry (deptak, klinika, telefon na low) w jednym przebiegu przed i po, różnice tylko z ruchomych elementów i ze zmian main; opisz je.
2. Światło działa tylko za `?look=full` (i pod własną nazwą składnika, jak światło na ścianach). Bez parametru `look` i w każdym zestawie bez tego składnika shader i piksele zostają jak na main. Test na to.
3. Testy progów z obu stron i miejsc podłączenia dla nowych plików (`npr/neon-air.ts`, `npr/shop-fronts.ts`) i zmian w `neon-field.ts`, `neon-look.ts`, `toon-neon.ts`, `toon-city.ts`, `toon-rooms.ts`, `prop-halo.ts`, `steam-vents.ts`, `neon-sources.ts`, `dusk-look.ts`. Zmienione wartości w istniejących testach wypisz w opisie PR z powodem. Nie luzuj progów niezwiązanych z tą zmianą.
4. Moduły czytane przez `npr/dusk-look.ts` nie importują `babylon.ts` (test tools/code-health/test/scan-loads.test.ts).
5. Mutacje: docs/mutacje/adr0143-p1d2b.json, `--ci` według S/mutacje-ci.md.
6. Koszt: high i low na klatkę, przed i po, wobec main; pamięć siatki; czas wejścia światła po skoku. Telefonu nie mierzymy, napisz to.
7. `pnpm gates` raz. Migawki NPR tylko, gdy zmienia się obraz bez `look`; wtedy to błąd, a nie nowa migawka.
8. ADR-0143: wiersz P1d-2b ze stanem i decyzją użytkownika oraz lista braków przekazanych do P1c, każdy z liczbą docelową. changelog.d.
9. Opis PR: S/pr-p1d-2b.md, bez tytułu, z ocenami obrazu podanymi wprost, listą braków i stopką jak w S/pr-breach.md.

## Kolizje
Nogi (worktree nogi): clips/*, bez wspólnych plików. Modele: character-models.ts, view-weapon.ts. Rejestru nie edytujesz.

## Braki z trzeciej oceny (do P1c, tu tylko do ADR-u)
- 1. Bruk pod różowymi witrynami OBRĄCZKI I SYGNETY (najważniejsza, widać ją w zwykłym marszu deptakiem). Wielkie różowe szyby świecą, a bruk 1 m od nich nie ma różu: L 0,17, h269, nas. 0,37, czyli ten sam fiolet co 4 m dalej (L 0,14, h263, nas. 0,42). Z kamery za Seki jest tam szaro: L 0,19, h250, nas. 0,28. Widać to też w klatkach 240 i 280 paska biegu. Dla porównania turkusowe witryny KOI barwią bruk wyraźnie, więc ulica wygląda niespójnie. Propozycja: różowa witryna ma działać na bruk jak turkusowa. Pas 0-2,5 m: h320-335, nas. 0,40-0,45, L 0,17-0,21, z wygaszeniem do fioletu na 4 m.
- 2. Szara plama na prawo od OBRĄCZEK, pod żółtą witryną: L 0,27, nas. 0,08, z białawymi smugami. Druga taka przed SREBRNĄ KROPLĄ: L 0,19, h240, nas. 0,15, szarozielona przy żółtych szybach. Światło żółte i fioletowe znoszą się tam do szarości. We wzorze bruk nie jest nigdzie tak szary i jasny. Propozycja: nas. co najmniej 0,30, L do 0,18; przed KROPLĄ h30-40, przy OBRĄCZKACH h300-330.
- 3. NEON KOI, bruk przy drzwiach: szyld jest mocno różowy, a pod nim zostaje brudny, brązowawy róż. 1 m od drzwi L 0,23, h310, nas. 0,25; 2-4 m dalej L 0,12, h328, nas. 0,43; na 5 m już fiolet h274. Najbliżej szyldu barwa jest najsłabsza, a powinna być najmocniejsza. Propozycja: h325-335, nas. 0,42-0,48, L 0,17-0,20 od progu do 3 m.
- 4. RAMEN, bruk: ton oliwkowobrązowy zamiast bursztynu neonu, L 0,21, h38, nas. 0,41. Czyta się jak brudny kamień, a nie światło szyldu. Propozycja: nas. 0,50-0,55 w promieniu 2,5 m od szyldu, L bez zmian 0,20-0,22, dalej szybszy spadek do fioletu.
- 5. Dół kadru kliniki jest za jednolity i za jasny: mediana L 0,15 wobec 0,11 w szkicu, cienie w całym kadrze 34% (moja miara bez górnego paska) wobec 42% w szkicu. Szeroka zieleń h197 zajmuje cały pas przed kliniką, a w szkicu bruk jest tam fioletowy h262 z węższymi plamami. Propozycja: bruk między światłami L 0,09-0,11, zieleń KLINIKI najwyżej 3 m od ściany.
- 6. Bruk pod latarniami i środek deptaka z kamery gracza: L 0,19 wobec ok. 0,10-0,14 we wzorze, szeroka blada plama bez kształtu. Propozycja: 0,12-0,14, barwa h265-285 z nas. 0,40.
- 7. Low (telefon): mgła jest piaskowobrązowa. Klinika L 0,36, h42, nas. 0,37 przy wzorze ok. h340-15, nas. 0,25-0,29, L 0,20-0,26. Deptak h26, nas. 0,39 przy wzorze h347, nas. 0,25. Koniec ulicy wygląda jak pył, a nie barwna mgła. Propozycja: nas. do 0,28, odcień 340-10, L w klinice do 0,30.
- 8. Mgła na high ma dobrą średnią, ale brakuje jaśniejszych kłębów przy światłach: na końcu deptaka p90 L 0,37 (w środku 0,34) wobec 0,50-0,62 w szkicu. Dlatego daleka ulica jest równą zasłoną. Propozycja: p90 0,45-0,50 przy latarniach i kurtynach, mediana bez zmian (0,29). Wada mniejsza, nie blokuje.
- 9. Koniec deptaka z wysokości gracza (kamera za Seki) oraz okolice Bramy Krakowskiej mają mgłę piaskową, h26-29, nas. 0,37-0,40. Róż i fiolet kurtyn prawie do niej nie wchodzą. Propozycja: przesunąć odcień do 345-10 i nas. do 0,30. Wada mniejsza.
- 10. Skok na nowe miejsce: przez ok. 20 klatek widać ciemny płat mokrej jezdni o ostrych brzegach, w klatce 30 już go nie ma. Dotyczy tylko teleportu i wczytania, nie marszu. Propozycja: światło bruku w pierwszych 10 klatkach albo zaczernienie przejścia. Wada mała.
