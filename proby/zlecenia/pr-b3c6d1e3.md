B3c6d1e krok 3 (ADR-0115). Meble, bariery i latarnie chunka czytają tylko elementy w zasięgu z danych. Bloki scen są upieczone. Wynik gry nad całym miastem jest równy main co do bitu.

Co się zmienia:
- meble (`chunkStreetProps`) liczone element po elemencie, ze SpatialHash 16 m; czytelnicy komórek biorą `piecesIn`;
- bloki scen w tablicy `scene-blocks.generated.ts`, którą piecze `pnpm map:bake`, z testem równości;
- bariery kładzione per linia, a latarnia czyta tylko linie w `LINE_REACH` od stopy;
- `CONTENT_REACH` przepieczony (140 → 101 par), pierścień przy Nabrzeżu 16 → 12 kafli.

Zasięg od chunka (rozgrzane miejsca gry), przed → po:
- bariery 907 → 449 m;
- meble 522 → 220 m;
- latarnie 590 → 316 m;
- auta 784 → 290 m.

Testy:
- Z11a: punkty łańcuchów w chunku;
- Z11b: wzór `piecesReach` i test `LINE_REACH`;
- Z11c: auta 16 działek czytają tylko stykające się chunki;
- Z3': lista zabytków z 6 punktów;
- dwa cudze testy zmienione z opisem w commitach.

Mutacje i pomiary są w ADR-0115, sekcja „Wykonanie (B3c6d1e krok 3, 11.12)”.

Bramki:
- typecheck, lint, depcheck, code-health: zielone;
- test:related: zielony;
- hashes:check: zielony, złoty hash bez zmian;
- tables:check: zielony;
- orto: 0, pomosty 19;
- skan: 4809 → 4809, bez nowych miejsc;
- test:rerun sim core app persistence: OK;
- build: zielony;
- sonda równości z main: równa.

Paczka settings +18,9 kB (tablica bloków).

Do przeglądu: topography-curator (treść `lublin`, rozstawienie mebli) i change-verifier (symulacja).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
