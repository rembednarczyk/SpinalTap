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
| jazda, najdłuższa | 419 ms | 507 ms |
| jazda, średnia 10 najdłuższych | 199 ms | 148 ms |
| pliki tekstur w karcie | 231,2 MiB | 197,9 MiB |
| UV mebli | 57,5 MB | 29,7 MB |

**Cel 30% spełnia marsz, jazda nie:** jej najdłuższą klatkę daje budowa wnętrza Alchemii za jednym razem i odśmiecanie, osobna sprawa. Mediana marszu 14,0 → 13,1 ms, ale biegi różnią się o 10-20%, więc progu 2% nie potwierdzają.

**Dowód.** Testy postaci, tekstur i mebli padają bez zmiany; 53 mutacje z 53 wykryte (`S/klatki/mut2-*`). Menu obejrzane, też po utracie kontekstu. `loop-and-render` czeka na dalekie postacie. Złote hashe bez zmian. Pięć kadrów ulic przed i po (`S/v-klatki-zdj1`): meble bez widocznych różnic, różnią się szyldy, lampiony i światło na ziemi. Testy silnika: `serveModels` czyta też adresy `data:`, bo podmiana `fetch` po innym pliku kładła na CI 13 testów; który plik ją zostawia, wypisze dziennik CI.
