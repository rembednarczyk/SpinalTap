# ADR-0143, fragment, porcja 1: okna, witryny i drzwi
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Baza: origin/main ca635a3c5 albo nowszy.
Ocena wzorcowej ulicy z 31.12 (S/fragment/ocena.json, pole wynik; wycinki S/fragment/ocena-c/): detal 7, głębia 6,5, światło 6,5, próg 8. Zdjęcia dzisiejszej gry: S/fragment/zdj1/po/*.png, lista kadrów S/fragment/lista.json. Wizja: S/wizja/shots/pelna-moc-{zdobienia,prog,mega}.png; liczby docs/plany/karta-wizji.md. L to jasność 0-1 z wartości sRGB.

## Zakres (wszystko tylko pod `look=full`/`elewacje`, bez parametru obraz bez zmian)
1. **Zgaszone okno:** szyba z L 0,03-0,06 na 0,15-0,18; rama i szprosy L 0,25-0,32 w chłodnej, stalowej szarości (nie w kolorze kamienia); ślemię na 0,64 wysokości i drugi szpros, czyli 6 pól; jeden skośny połysk. Mrok kadru ma zostać: udział pikseli L < 0,12 spada najwyżej o 5 punktów w zdobienia i prog.
2. **Różowe witryny:** kolor z [1; 0,42; 0,78] na ok. [0,9; 0,28; 0,66], tył pokoju ciemniejszy o 35 %. Cel: mediana L ok. 0,45, p90 najwyżej 0,60 (dziś 0,58 i 0,83). Najwyżej dwa różowe przęsła na dom. LIGHTS zmienia też odbicie i światło na ścianie: sprawdź w kadrach klinika i ulica-wsch. Szyld KLINIKA ma być jaśniejszy od szyb. Tarcza i znaki kliniki bez czerwonego pola.
3. **Szerokie szyby** kliniki, SIECI i OBRĄCZEK (ponad 2,2 m): filarek 0,40 m z łukiem odcinkowym, narysowany w shaderze pokoju, a nie bryłą (limit trójkątów 14 frontów jest wyczerpany i nie wolno go podnosić). Musi zgadzać się z drzwiami kliniki (głębia szyb spasowana, życzenie użytkownika z 30.12).
4. **Drzwi** SETKA KROTEX, SREBRNA KROPLA, SIEĆ i RAMEN: zamiast gładkiego turkusu (#3fa1a9) pokój za szybą, jak w drzwiach kliniki (`npr/door-panes.ts`). Ustal najpierw, który plik rysuje turkus.
5. **Parter Starego Buksa:** dwa otwory w bursztynie, L ok. 0,45.

## Decyzje użytkownika, których nie ruszasz
- Trzy okna akwarium Neon Koi, mural, karp, szyldy, sieć na ścianach.
- **Liczba zapalonych okien pięter** zostaje dzisiejsza: mrok (22.12) mówi „mniej zapalonych okien w mieszkaniach”. Przygotuj tylko dwa zdjęcia dla użytkownika (prog, zdobienia) z próbną liczbą: 25-30 % okien pięter na 14 domach fragmentu i co najmniej 2 na front, sylwetka w 40 % z nich. Próbna liczba nie wchodzi do commita; opisz w raporcie, które stałe zmieniłeś.
- Limity siatki, wywołań i świecącej powierzchni (2 % na front) bez zmian.

## Pliki
packages/engine/src/npr/{toon-rooms,toon-city,toon-shops,shop-fronts,dusk-look,door-panes,toon-panes}.ts, renderer/mapcity/door-models.ts. Nie ruszaj npr/wet-mirror*, neon-look, line-art, wall-paint, sygnetów i szyldów: to porcje 2-4.
Kolizje: `obsada` (renderer/clips, model-rig, character-*), `schody3` (mapcity/cell-ground, steps-*, terrain-fine), `radiowoz` (sim). Rozłączne. `toon-shader.ts` ma 499 linii, nie dokładaj.

## Obraz i dowód
- Próby przez `pnpm podglad`, dowód przez `node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/cli.ts … --ci --ref HEAD --przed origin/main` (docs/agenci-kroki/zdjecia.md). Kadry: zdobienia, prog, mega, klinika, portal, ulica-wsch nocą w deszczu; zdobienia i ulica-wsch o 13:00; zdobienia, prog przy quality=low.
- Arkusz: wizja, przed, po, w jednym rzędzie na kadr, podpisy po polsku. Tabela zmierzonych L przed, po i w wizji.
- Sprawdź migotanie szprosów w ruchu (seria 3 klatek co 4 cm) i koszt klatki przed i po: na telefonie (low) najwyżej +3 %.
- Miasto stoi na tych samych shaderach: obejrzyj też jedną ulicę spoza fragmentu (Grodzka albo Lubartowska).


## Runda 4 (decyzja użytkownika 31.12: „okna tak; zapalić więcej okien; drzewa tak”)
Najpierw scal origin/main. Uwagi oceny 3 z wynikami i liczbami: ostatni wynik z polem „wady” w /root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/workflows/wf_9aed612d-c76/journal.jsonl. Zakres, nic ponad to:
1. **Telefon (quality=low), drzwi SETKI KROTEX, SREBRNEJ KROPLI, SIECI i RAMEN**, rysowane w shaderze bez nowych trójkątów: pas trzech szyb na 1,25-1,65 m (bursztyn L 0,50-0,55), szczelina między skrzydłami 0,03 m, dwie kwatery na skrzydło, płyta stalowa L 0,18-0,25 zamiast turkusu. Naświetle RAMEN bursztynowe jak na high, bez pomarańczowej kreski nad drzwiami SETKI i KROPLI.
2. **SIEĆ w dzień:** oba przęsła w jednym neutralnym odcieniu, L 0,10-0,14, różnica barwy do 0,03.
3. **Więcej zapalonych okien na piętrach 14 domów.** Punkt wyjścia: S/pm/fokna/proba-okna.patch (S/pm/fokna/dla-uzytkownika-ile-okien.jpg to arkusz, na który użytkownik się zgodził). Próba dodawała tylko 2-4 okna na kadr; dojdź do 25-35 % świecących okien pięter w kadrach zdobienia i prog (wizja ok. połowy), nieregularnie, bez widocznego wzoru co piąte okno, w kolorach mieszkań, które już są. Udział cienia L < 0,12 nie spada o więcej niż 5 punktów wobec main (zdobienia 35,6 %, prog 44,0 %). Tylko te domy i tylko nocą; reszta miasta bez zmian.
4. **Trzy drzewa:** gładkie korony przy (316; -79,9), (300,3; -76,3) i (288; -73,5) przy `look=full` zmieniają się na istniejące drzewo z liśćmi (mapcity/tree-plan.ts, prop-green.ts), w tym samym miejscu, z tą samą wysokością i bryłą pnia. Osobny commit. Korona nie zasłania NEON KOI ani szyldu kliniki bardziej niż dziś. Na telefonie zmieść się w budżecie trójkątów: na deptaku jest 1,47 mln limitu i ma go nie przekroczyć; gdy pełne drzewo się nie mieści, daj na low jego oszczędną wersję i napisz ile kosztuje.
5. Nieblokujące, jeśli proste: tarcza kliniki 0,08-0,10 m w stronę szprosu, dwa pionowe szprosy naświetla SIECI, szprosy witryn L 0,18-0,25.
Kadry: na low SETKA z KROPLĄ, SIEĆ, RAMEN; SIEĆ w dzień; zdobienia, prog i koi na high i low; zdobienia w dzień. Pliki szyldów (koi-sign*, mapcity/{sign-plan,blade-housings,canyon-signs,neon-curtain,prop-civic}.ts) zmienia równolegle gałąź feat/adr0143-fragment-szyldy: nie ruszaj ich.
