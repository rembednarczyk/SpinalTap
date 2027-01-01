## perf(engine): mgła neonów liczona raz na obraz, ten sam wygląd (ADR-0079)

Dotyczy tylko `?look=full`. Mgła w świetle neonów liczyła się w każdym rysowanym fragmencie, także zasłoniętym potem. Teraz powstaje raz na klatkę w małej teksturze przed okiem, a fragment robi z niej 2 odczyty; bliżej niż 10 m i w dzień nie liczy nic.

**Dowód** (GitHub 53183349592 i 53185064724, noc, 1833 × 616, odczyty mgły na piksel obrazu, siatka 3D przed → tekstura 2D po):
- `high`: Rynek 5,0 → 2,5, Krakowskie 2,9 → 2,4, zdobienia 5,3 → 3,5, mega 4,5 → 2,6. Do tego same kafle: najwyżej 0,7 odczytu siatki na piksel na `high` i 0,26 na `low`, raz na klatkę.
- `low`: odczytów więcej (1,2–2,1 → 2,4–3,3), ale z płaskiej tekstury. Działań na fragment mniej w obu: 231–876 → 46 i 57–193 → 46.
- Obraz (1833 × 616): nieruchome piksele różne o co najmniej 4 z 255 to najwyżej 1,3% na sucho i 1,4% w deszczu z `elewacje` (próg 2%; GitHub 53197461125). Przy obrocie i marszu kamery obraz skacze z klatki na klatkę tak samo jak z dawną pętlą (53192109019).
- Mutacje (53187662385): 66 z 67 wykrytych; ostatnia dopisuje nazwę nieużywanej tekstury i nic nie zmienia.

`?koszt=moc`: osobne okno samej mgły (13 okien), napis o kolejnych wczytaniach, tempo okna to szybszy z dwóch odczytów (G-2346).

**Skąd 10 ms poza kreską:** nie z rysowania sceny. Między 69091fe10 a b66f8247f Rynek ma te same odczyty i nadmiar rysowania.

**Nie sprawdzono:** zysku w ms na telefonie (następny `?koszt=moc`) i obrazu na prawdziwej karcie graficznej. Kadry `ab` powstały przed poprawką testów, kod shadera jest ten sam.
