Naprawia: G-2104, G-1399, G-2092, G-2093, G-2094, G-2095, G-2096, G-2097, G-2098

Ręka, która niczego celowo nie dotyka, wisi przy ciele i nie wchodzi w ciało ani w ubranie. Kąt ramienia zależy od miejsca w kroku, a nie od najszerszego miejsca całego cyklu.

## Przyczyny i zmiany
- **G-2104** (ręce za daleko od ciała): jeden kąt na cały krok musiał minąć najszersze miejsce. `arm-clear.ts` ustawia rękę w każdej klatce według odległości od ciała, które stoi teraz (`body-now.ts`: tabela pliku, nogi i spódnica z tej klatki). Dwa męskie klipy stania trzymały pięść przed brzuchem, ręce biorą teraz ze spokojnego klipu (`body-pose.ts`).
- **G-2092, G-2093** (znak): ogłuszenie i skok skręcały ręce do ciała. Pozy podają teraz „o ile od ciała”, a znak stawia jedna funkcja `outBy`.
- **G-2094** (daleki tłum): telefon, picie i zamiatanie miały ręce w tułowiu, poprawione w `activity-poses.ts`.
- **G-2095** (sprint z przodu): dłoń z przodu wymachu idzie do osi, nie na zewnątrz.
- **G-2096** (telefon do chodu): ręce schodzą 1,6 s, wolniej niż reszta pozy.
- **G-2097** (ranny, siad, papieros, picie, skrzynka, obrót): to samo odsunięcie co w chodzie.
- **G-2098** (kurtka założona w grze): kąt liczony raz po założeniu ubrania, z grubością mankietu.
- **G-1399** (torba i skrzynka): torba wisi z prawej pięści obok nogi, skrzynka leży poziomo między dłońmi (`carried-load.ts`).
- `spring-bones.ts`: kości włosów i ubrań liczą to samo bez nowych obiektów w klatce (obroty identyczne co do bitu, `spring-bones-same.test.ts`). Potrzebne, bo odsuwanie rąk dokładało czasu pozowania.
- W ruchu ręka odchyla się od uda najwyżej 3 rad/s, a przedramię biegnącego nie dostaje zapasu na luźny rękaw: bez tego nadgarstek szarpał do 205 mm w klatce.

## Pomiary (dłoń; ziarno 1)
| miara | przed | po |
|---|---|---|
| średnia odległość od ubrania w chodzie | 35 do 87 mm | 14 do 30 mm |
| średnia odległość w staniu | 15 do 120 mm | 1 do 31 mm (Ume 66, pochylone plecy) |
| ogłuszenie, dłoń w ciele | 68 do 168 mm | do 11 mm |
| ranny na kolanie, dłoń albo przedramię | 33 do 61 mm | dłoń do 12, przedramię do 37 mm |
| kurtka Hebi, dłoń / przedramię | 28 / 21 mm | 0 / 3 mm |
| skok nadgarstka na klatkę, telefon do chodu | 195 do 253 mm | 32 do 39 mm (sam chód ok. 20) |
| skok nadgarstka na klatkę, sprint, Kurosawa | 149 mm | 153 mm |
| czas procesora na klatkę 8 postaci w chodzie w Node, 5 par | 100% | 76 do 84%, mediana 80% |

W chodzie, truchcie i biegu dłoń ma 0 mm w ubraniu u wszystkich ośmiu postaci.

## Odstępstwa od celu
- Najdalsze miejsce kroku: cel 60 mm, a Tetsu i Kaito mają 62 do 67, Kurosawa 68.
- Ramię w staniu: cel ok. 10°. Lewe / prawe: Seki, Mei i Hina 24 / 9°, Hana 26 / 11°, Ume 17 / 7°, Tetsu i Kaito 14 / 1°, Kurosawa 23 / 5°. Lewe jest szersze, bo odstawiona lewa noga klipu wypycha spódnicę albo bluzę.
- Skok nadgarstka na klatkę w chodzie urósł z 7 do 20 mm na 9 do 25 mm (30 kl./s), bo ręka omija nogę w ruchu.
- Ranny w chodzie: skok 28 do 64 mm zamiast 9 do 42, ręka odstaje średnio o 34 do 85 mm. Na main dłoń wchodziła tam w ubranie do 61 mm.
- Telefon do chodu: skok jest nadal większy niż w samym chodzie.
- Zostają drobne wejścia: Hana przy obrocie w prawo 18 mm, przedramię Kurosawy w siadzie i przy papierosie 9 mm, Ume przy papierosie 8 mm. Hana w siadzie trzyma dłonie nad kolanami.

## Testy
`arm-close`, `arm-poses`, `arm-flung`, `arm-load`, `arm-body` (nowe), `crowd` (telefon, picie, zamiatanie), zaostrzone progi w `arm-room`. Zmienione oczekiwania: `arm-lean` (prawa dłoń przy 7 m/s ponad 1° zamiast 2°, skutek G-2095), `activities` (dłuższe czekanie, bo ręce schodzą 1,6 s), `carry-activity` (torba w prawej pięści), `spring-bones-same` (mniej odczytów macierzy), `character-inspect` (siatka sprawdzana w skoku z tym samym progiem 0,98, bo pod pachą ręki wiszącej przy ciele materiał się składa: 97,7% trójkątów zamiast 98,1%). Mutacje: `docs/mutacje/rece-w-ciele.json`, 97 sztuk: 91 pada, 6 jest równoważnych i tak opisanych.

Migawki `rynek-twarz` i `rynek-marsz` odświeżone: zmieniły się tylko ramiona i dłonie Seki oraz cień ręki na nodze.

Symulacja, zapis i złote hashe bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
