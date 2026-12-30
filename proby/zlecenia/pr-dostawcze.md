## Auta dostawcze omijają ławki, donice, pomniki i ogródki na ulicach pieszych (G-2224)

**Dla gracza**
- Rano auto dostawcze jedzie po deptaku łukiem między bryłami, zamiast przez nie. Skręca jak prawdziwe: promień co najmniej 6 m, bez skoku kierunku.
- Meble i pomniki stoją tam, gdzie stały.

**Jak**
- Linia przejazdu powstaje raz, przy imporcie (`van-line.ts`), z obrysem większego z dwóch aut i 0,25 m odstępu. Za bryły liczą się też ogródki i siedzący ludzie (`van-room.ts`).
- Gdzie auto się nie zmieści, trasa kończy się prosto przed przewężeniem i zaczyna za nim. Dziś takiego miejsca nie ma: wszystkie 20 tras jest przejezdnych w całości.
- Płoty przy linii dostaw zostawiają jej ten sam odstęp (zmienione wycięcia dwóch płotów).

**Dowód**
- `van-lines.test.ts`: obrys auta z obrotem na każdej trasie, 41 trafień przed, 0 po; `pnpm dowod` pada bez zmiany.
- Z listy `LEFT` w `lane-clear.test.ts` zeszło 27 brył; zostaje Alchemia P-1.
- Zdjęcia przed i po: `dostawcze-arkusz-krakowskie.png`, `dostawcze-arkusz-archidiakonska.png`.

**Do decyzji: jeden czerwony złoty ślad**
`traffic-golden`, „she on Alchemia's ramp, then the end of the deptak's ring”: `336 came, 336 went` → `328 came, 328 went`, `12c9b8f9cf6c db0973b402cc` → `d7948a7ad49b c86cbbc03116`. Różnią się tylko dostawy; inne pojazdy w żadnym kroku.

**Znane**
- Gdy Seki stoi na linii, auto jak dotąd czeka, a potem ją omija. Ten objazd nie zna mebli: w sondzie trafia w bryłę w 7 z 597 ustawień (przed zmianą w 3 z 612).
- Dla kuratora: Archidiakońska między ogródkiem a płotem ma ok. 0,27 m zapasu na stronę. Czy dostawa tam wjeżdża?
