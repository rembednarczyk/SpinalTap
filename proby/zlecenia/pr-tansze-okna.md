**Co się zmienia dla gracza.** Obraz zostaje ten sam, a karta liczy mniej. Ściana między oknami nie liczy już świateł domów, szarego szkła ani szprosów, witryna losuje swoje światło raz, a gra bez `?look` nie pyta o światła próbnych wyglądów.

**Koszt** (średnia liczba działań na piksel frontu, 14 domów wzorcowej ulicy, noc; pliki w `S/tansze-okna/`: `przed.json`, `po.json`):

| wariant | ściana piętra | okno piętra | ściana parteru | szyba parteru |
|---|---|---|---|---|
| bez `look` | 638,5 → 511,5 | 638,4 → 623,9 | 632 → 497,1 | 619,5 → 605,1 |
| `low`, full,elewacje | 3928,9 → 3636,5 | 4656,9 → 4547,1 | 3780,3 → 3538,1 | 5080,5 → 4965,1 |
| `high`, full,elewacje | 3949,9 → 3657,5 | 4678,9 → 4569,1 | 3804,3 → 3562,1 | 5105,4 → 4990,1 |

Próbek tekstur tyle samo, tekst żadnego wariantu nie urósł (`tekst.json`).

**Dowód.**
- Stary i nowy shader na siatce pikseli frontów: 0 różnic na 1 021 952 pikselach w 9 zestawach znaczników (`obraz-1.json`, `obraz.json`).
- Zdjęcia z GitHuba przed i po: 15 par, żadna nie jest co do piksela ta sama (3,0–34,1% pikseli), ale para tej samej wersji też nie (4,4–40,0%). W trzech obejrzanych parach (`ark2.png`) różni się to, co się rusza (ryby, szyldy, dym). Kontrola podmieniła stary i nowy shader w jednej grze z zatrzymanymi zegarami (SwiftShader, `low` i `high`, noc i dzień, bez `look`, `full` i `full,elewacje`): na frontach 0 różnych pikseli, różni się tylko para nad studzienką, tak samo jak między dwoma zdjęciami tej samej wersji.
- `facade-pane-cost.test.ts`: poza oknem nie pada żaden los (na parterze najwyżej jeden, o bramę), obraz jest taki jak w shaderze bez wyjść, a za wyjściami nie ma pochodnych ani tekstur.
- Mutacje: 42 z 42 pada (`mut2`); dwie pozostałe nic nie zmieniają.

**Nie sprawdzono:** czas klatki i szwy na prawdziwej karcie i telefonie. Licznik zakłada, że karta omija niewybraną gałąź; na brzegach okien liczy obie.
