Gdy w marszu po Krakowskim przybywa na ulicy kilka osób naraz, gra krócej się przycina. Menu postaci nie trzyma w karcie drugiej kopii tekstur Seki. Na telefonie nie zmierzono.

Naprawia: G-2041
Część G-2249

**Zmiana**
- Postacie nowego kawałka ulic: jedna na obraz, od najbliższej. Od razu: do 40 m, wróg zaalarmowany albo w walce, pierwszy obraz gry i wczytania, metro i skok ponad 30 m. W teście przejazdu (14 m/s) żadna nie czeka 10 obrazów i każda pojawia się dalej niż 40 m.
- Tekstury Seki raz w karcie dla gry i podglądu.
- Współrzędne tekstur mebli ulic w dwóch bajtach.
- Test: zapas floty liczy się z największego auta.

**Pomiar** (bez karty, `full,elewacje`, mediana z 3 par, praca procesora; `S/klatki/w`, `tabela.mjs`)

| | przed | po |
|---|---|---|
| marsz, najdłuższa klatka | 176 ms | 100 ms |
| marsz, mediana | 14,0 ms | 13,1 ms |
| jazda, najdłuższa | 419 ms | 507 ms |
| jazda, średnia 10 najdłuższych | 199 ms | 148 ms |
| pliki tekstur w karcie | 231,2 MiB | 197,9 MiB |
| UV mebli | 57,5 MB | 29,7 MB |

**Cel 30% spełnia marsz, jazda nie:** jej najdłuższą klatkę daje budowa wnętrza Alchemii za jednym razem i odśmiecanie, osobna sprawa. Mediany biegów różnią się o ok. 10-20%, więc progu 2% nie da się nimi potwierdzić; sama kolejka kosztuje 4 µs na obraz.

**Dowód.** Testy postaci, tekstur i mebli padają bez zmiany; 53 mutacje z 53 wykryte (`S/klatki/mut2-*`). Menu: szybkie otwieranie i utrata kontekstu obejrzane. `loop-and-render` czeka teraz na dalekie postacie, bo wchodzą po jednej. Złote hashe bez zmian.
