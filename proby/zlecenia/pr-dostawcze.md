## Auta dostawcze omijają ławki, donice, pomniki i ogródki na ulicach pieszych (G-2224)

**Dla gracza**
- Rano auto dostawcze jedzie po deptaku łukiem między bryłami, zamiast przez nie. Skręca jak prawdziwe: promień co najmniej 6 m.
- Meble i pomniki stoją tam, gdzie stały.

**Jak**
- Linie liczy raz `pnpm osm:props` (`van-line.ts`, `van-room.ts`): obrys większego z dwóch aut i 0,25 m odstępu, także od ogródków i siedzących ludzi. Wynik w `van-lines.generated.ts` czytają testy; gra go nie ładuje.
- Gdzie auto się nie zmieści, trasa kończy się przed przewężeniem. Dziś takiego miejsca nie ma.
- Dwa płoty przy linii dostaw mają zmienione wycięcia.

**Dowód**
- `van-lines.test.ts`: obrys auta na 20 trasach, 41 trafień przed, 0 po (`dostawcze-dowod3`).
- Z listy `LEFT` zeszło 27 brył; zostaje Alchemia P-1.
- Zdjęcia: `dostawcze-arkusz-{krakowskie,archidiakonska}.png`.

**Złoty ślad zmieniony po kontroli**
`traffic-golden`, „she on Alchemia's ramp, then the end of the deptak's ring”: 336 → 328 came i went, `12c9b8f9cf6c db0973b402cc` → `d7948a7ad49b c86cbbc03116`. W ruchu różnią się tylko dostawy (Królewska, Noworybna, Jezuicka); dochodzą też dwa numery brył w kawałku mapy, w którym zmieniło się wycięcie płotu przy linii dostaw.

**Znane**
- Gdy Seki stoi na linii, auto jak dotąd czeka i ją omija. Ten objazd nie zna mebli: w sondzie trafia w bryłę w 7 z 597 ustawień (przed zmianą 3 z 612).
- W porze dostaw od godziny zależą tylko ludzie, ogródki i stragany stoją na stałe. Miejsc z ludźmi, które zatrzymują auto, jest 13 (przed zmianą 21), wszystkie były już wcześniej. Auto i przechodzień nadal potrafią się zakleszczyć, jak na main.
- Na Archidiakońskiej jest ok. 0,27 m zapasu na stronę. Kurator przyjął wjazd dostawy w tę ulicę.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
