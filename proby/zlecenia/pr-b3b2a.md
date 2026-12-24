## Co
ADR-0115, krok B3b2a (sim, treść ulicy per chunk i leniwie):
- łańcuchy ulic (`roads.ts`, `streetChainsOf`) liczone per ulica z kawałków wszystkich chunków, w których warstwa `map` wymienia jej nazwę (3–12 chunków, najdalej 654 m). Bufor kafla nie wystarcza: 40 łańcuchów aut ma różną liczbę pasów na długości ulicy, a pasy liczy większość tej długości (wymaganie kuratora z przeglądu #1403);
- parkingi (`car-parks.ts`, `listedOnce`), pasy przy krawężniku (komórki 32 m w `crowd-kerb-parks`), drogi serwisowe i chodniki (`kept-ways.ts` z `parked-room`), `parkingShift` w `traffic-parking`, kamienie pamięci (`remembrancePlacesNear`); `parked-cars` leniwie, treść aut bez zmian;
- nowa kontrola skanu `chain-seam-end` (ślepy koniec ulicy aut na szwie kafla): 0 miejsc na main i na gałęzi; łańcuchy cięte per kafel dałyby 58.

Plan B3b2b (bariery, fara, targ, meble) i aut per kafel jako osobnego PR-u treści: ADR-0115, sekcja „Wykonanie (B3b2a)”.

## Wynik wobec main
- Bitowo równy main; złoty hash bez zmian, `hashes:check`, `tables:check`, skan 4801 → 4801 bez nowych miejsc.
- `bench:ab` (mediany 6 par): import sim 1660 → 1679 ms, sterta po nowej grze 242 → 243 MB, teleport na Nabrzeże 167 → 162 ms; całość −2,5%, w szumie. Import nie maleje, bo `traffic.ts` nadal czyta ulice i parkingi całego miasta (dług B3b4/B3c). 12 plików testów sim czytających zmienione moduły: −4,3%.

## Testy
14 nowych testów (każdy < 2 s), sondy mutacyjne 15/18 czerwone (3 zielone przy skrótach równych main). Lokalnie: typecheck, lint, depcheck, build, code-health, core+sim+persistence 3684 i engine+app 2969 testów.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
