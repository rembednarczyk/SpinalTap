Krok B3c6d1c z ADR-0115: `setup` świata nad startem, Nabrzeżem i QUAY nie czyta treści kafli, które nie są wczytane.

Zmiana:
- miejsca tłumu i przechodniów per chunk (`crowdSpotsOf`, `activitySpotsOf`, `seatSpotsOf`): lista źródeł z kotwicą (punkt, o który pytano, bez odczytu mapy) i pieczone przesunięcie miejsca od kotwicy 9,38 m (`RESIDENT_SPOT_SHIFT`, `pnpm map:bake`); miejsca chunka to te same obiekty i ta sama kolejność co cała lista przefiltrowana do chunka; zapamiętane dopiero po udanym liczeniu (k1498);
- siedzenia sprawdzają miejsca przechodniów i postaci gry tylko w pobliżu (`activitySpotsNear`, `gameActorsNear`);
- `bySpot` w `barrier-room` pyta miejsca chunków w zasięgu punktu, nie siatkę miasta;
- `nearCrowdBlock` bierze bloki scen M0 i Kanału dopiero przy miejscu sceny (`GAME_SCENES[].site`), jak `nearGame`;
- sceny kart w ulicy i pokojach chunka (myjnia, Rynek, Grodzka, deptak, Po Farze, Lubartowska, Plac Zamkowy, zaplecze Koi) tylko dla chunka, który styka się z miejscem sceny z karty (`ROOM_DETAILS`);
- `GroundField.bridges`: pośrednik per most z pudełkiem z planu, obrys i oś z chunka mostu przy pierwszym odczycie (bez nowego członka `GroundField`, nadal 20);
- cudzy test B3c6d1 (`tile-registry-readers`, „is made over the tiles round the start”): pudełka mostów są teraz równe miastu, a odczyt mostu nabrzeża pada z nazwą chunka; mutacje B3c6d1, które ten test łapał na main (rekord chunka przed odczytem, plan czytany od razu), dalej czerwone.

Wzorce: World Partition (Unreal), Virtual Proxy i Lazy Load z „gotowe dopiero po udanym liczeniu” (GoF, PoEAA), Spatial Partition z fazą szeroką po pudełkach („Game Programming Patterns”), pieczenie z testem równości. Szczegóły i różnice w ADR-0115, „Wykonanie (B3c6d1c)”.

Wyniki:
- odczyty duchów przy `setup` nad startem, Nabrzeżem i QUAY (rejestr z duchami zamkniętymi od początku): 141 / 431 / 0 → 0 / 0 / 0; `bridges` (liczba i pudełka) 127 / 348 / 498 → 0;
- czas `setup` (jeden przebieg sondy): start 1,75 → 1,10 s, Nabrzeże 1,13 → 0,37 s, QUAY 3 → 2 ms;
- wynik gry równy main: złoty hash bez zmian, test dwóch przebiegów Lublina zielony, `hashes:check`, tablice 67/67, orto 0, skan 4809 → 4809 bez nowych miejsc; sonda równości (całe listy miejsc, `nearCrowdBlock` i `bySpot` na 1 316 484 punktach, ulica i pokoje wszystkich chunków, katalog, bariery, mosty, świat po `setup` i po 60 krokach nad czterema punktami) identyczna z main;
- paczka +2,0 KB min, +0,6 KB gzip.

Zostaje B3c6d1d (ADR-0115): zasięg treści chunka przy krawędzi pierścienia (dziś treść każdego chunka Starego Miasta, Krakowskiego i Podzamcza czyta całą grupę 18 chunków przez teren sąsiadów, bariery i auta na działkach), meble, `clearOfGame` i `groundY` przy krawędzi.

Bramki: typecheck, lint, depcheck, code-health, test:related (40 plików, 331 testów), test:rerun sim core app persistence (702 pliki, 4879 testów), hashes:check, tables:check, map:bake bez zmian w drzewie, orto:diff 0, scan:diff bez zmian, build zielone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
