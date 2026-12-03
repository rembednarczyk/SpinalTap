# Testy na krawędzi ziarna (origin/main b7aec772, 30.11)
Metoda: lokalna zmiana w kopii (Simulation.create dodaje SEED_SHIFT do ziarna), pełne packages/sim (shift 0,1,2,3) i packages/app (0,1,2),
potem sondy pojedynczych plików (shift -2..4, G909_OUT, console.log w kopiach zz-*). Kopię i zz-* usunięto.
Surowe wyniki były w scratchpadzie sesji 30.11 (nie w repo).
Uwaga: shift zmienia ziarno WSZYSTKICH symulacji w teście (także np. seed 5 zapisany w snapshotcie), więc część padnięć to artefakt (np. "saved.seed 5").
Bazowy shift 0: wszystkie 2583 testy sim zielone.

## Szczegóły (ziarna w teście -> ziarna sąsiednie)
1. w3-start-save-session "the same duel from the start save": sesja ziarno 77 (domyślne), after.seconds < 0.75 (PISTOL_DUEL_SECONDS/2). Ziarno 77 = 0.68 s (5 strzałów), 75/76/80/81 = 0.85 s (6 strzałów). Tylko 77 przechodzi; margines 1 krok walki.
2. to samo, korytarz S z karabinu (mediana 75-77): kills mediana > 2 oraz hp mediana > 0.6. Ziarna 73..81 kills: 3,2,2,4,3,3,2,3,2 (>2 w 5 z 9), hp: .64,.64,.73,.64,.64,.58,.58,.64,.64. Okna 73-75, 74-76, 79-81 dają mediany kills 2 (pada), 78-80 daje hp 0.58 (pada). Mediana trzech to nadal rzut monetą.
3. korytarz S poziom 6 (pistolet): mediana kills <= 2 i hp < 0.4. Ziarna 73..81 hp: .37,.48,.37,.25,.58,.48,.25,.37,.48; kills 2,2,2,2,3,3,2,2,2. Mediany wszystkich okien 3 ziaren: kills 2, hp 0.37. Bezpieczny wg okien, ale margines 0.03 i 0.4 leży między .37 a .48.
4. w3 duel poziom 6: seconds > 1.5, ziarno 77 = 1.72, inne 2.28-2.57. Bezpieczny (dolna granica).
5. gun-tactic "novice in the lower half": ziarno 5, low.shots < high.shots; 14 vs 16 (margines 2). Ziarno 6: 14 vs 14 (pada), 7,8,9: 15/16 vs 14-15 (ok, margines 1), 3: 14 vs 15. Test "pressure" (story<normal<hard strzały i uniki): 17/19/21, margines 2 strzały; sąsiednie ziarna 15-17/18-19/19-21 ok.
6. attack-tokens (6 strażników, FLOOR, ziarno 2): kąt rozstawu >= 0.611 rad; ziarno 3: 0.572, ziarno 4: 0.532 (padają). Ziarno 2 przechodzi (wartości nie mierzono).
7. traffic-junction-drive Ruska/Lwowska: stood <= 113 (ziarno 3) i <= 106 (ziarno 7). Zmierzono 102.6 (ziarno 3, margines 9%) i 95.5 (7, 10%). Ziarna 2..9: 50.9, 102.6, 106.0, 136.9(!), 57.3, 95.5, 117.0(!), 206.6(!). Kolizje 0-1 (limit 22/24, bezpieczne). Mełgiewska: limity 348/338 vs 94.8/283.4 (ziarno 7: margines 16%). 3 Maja: 7 s vs 59/40 (bezpieczny).
8. traffic-leader (G-999) ziarno 3/7: scenariusz zależny od rozkładu aut (pair null / went 6.4 < 7.5 dla ziarna 4). To fixture ziarna, nie próg: pada tylko przy zmianie ziarna lub kolejności losowań ruchu.
9. traffic "takes turns at crossings": odstęp > 1.9 (ziarno 4: 1.66) i > 1.75 (ziarno 6: 1.73). Ziarno testu przechodzi, margines niezmierzony; ziarna sąsiednie na krawędzi.
10. vehicle-carjack "hurts by speed": speed > 12; ziarno 6: 7.38 (pada), ziarno 3 ok. Margines ziarna testu niezmierzony.
11. combat-pace (W-3 hebi_enforcer hard death, ziarna 1-3): pasmo [11,27] z komentarzem "pasmo trzyma też inne ziarna 1-10"; ziarno 6 = 10.43 s (pada). Pasmo nie obejmuje ziarna 6, ale to wzorcowy test (3 ziarna + pasma z 10 ziaren). Bezpieczny.
12. metro-chase (G-368, bramka 3 s, ziarna 3,5,11): ziarno 12 -> null (strzał nie padł w 3 s, "kanal B"). Test już sprawdza 3 ziarna, ale okno 3 s jest cienkie; propozycja: dłuższe okno albo więcej ziaren.
13. reputation "load mid-escape" (seed 11) i flee-dead-zone "load while it stands" (seed 11): reactions toEqual [[1828,"flee"]] / length 1; na ziarnach 12 i 14 dochodzi drugi uciekinier (1829/1830). To G-326/G-369: dokładna liczba uciekinierów zależy od tłumu (ziarno i trasy). Propozycja: filtrować po id spaceru.
14. wave1-net "clean quick elimination earns S" (seed 31), m1-loop (seed 99, shift 2: 'active' nie 'cleared'), m4-loop (seed 41, napis celu: 'Someone is waiting' zamiast 'Go back to Hana', shifts 1 i 2), save-load-contract-ended (7 vs 8 strażników), difficulty (crew hp, 6 testów), streaming (east_lot vs car_wash), contract-raid (wybór raid_east/north zależy od ziarna): scenariusze związane z ziarnem (skład ekipy zlecenia, wybór trasy rajdu), pękają na każdym innym ziarnie, bez progu. Ruszają je tylko zmiany kolejności losowań, nie geometria.
15. ads-melee (crit zamiast 30 na ziarnie 5/11), loot/loot-level/loot-style (dokładne eddies 17/68/79), reinforcement-sidestep (hash), armor-zones, takedown-body: dokładne wartości z losowania ziarna (złote liczby). Pękają przy zmianie strumienia losowań, nie geometrii.
16. micro-events (street-scenes, street-crime-*, micro-*, save-load-micro-body/crowd-panic, g938): ziarno wybiera, że mugging/aid pojawia się w danym miejscu; inne ziarna dają null. Fixture zależny od ziarna.
17. weather-session, character-menu-ui (rzadkość lootu 'uncommon'): ziarno wybiera pogodę/przedmiot. Fixture.

## Podsumowanie niepodatnych (przeszły na wszystkich shiftach)
W sim reszta 2400+ testów przeszła na shiftach 1,2 (3 w sim), w app 640 z 653 na shiftach 1,2.

## Postęp
- Zrobione 30.11–1.12: punkty 1–4 (#1235), contract-raid z punktu 14 (#1236), 5 „novice” (#1240), 13 (#1241), 12 (#1242), 10 (#1243), 6 (#1244, G-1058), 9 (G-1059, #1245, #1246).
- 2.12, punkt 5 „pressure”: ziarna 2–9 dają strzały 15–17 / 17–19 / 18–21 i uniki 8–9 / 10–11 / 12–14; sąsiednie poziomy różnią się o 1 strzał na ziarnach 3, 4, 7, 9. Test liczy sumę ziaren 5–7 (50/55/61 strzałów, 25/32/36 uników), każde okno trzech kolejnych ziaren trzyma co najmniej 3 strzały i 4 uniki zapasu; przebieg (poziom, ziarno) to osobny test, ok. 1 s.
- 2.12, punkt 11 combat-pace: ziarna 1–10 × 18 przypadków, wypada jedna wartość (W-3, hebi_enforcer, Hard, śmierć na ziarnie 6: 10,43 s wobec 11). Test trzyma w pasmach medianę ziaren 1–3; mediana każdego okna trzech kolejnych ziaren mieści się we wszystkich pasmach. Czas bez zmian.
- 2.12, punkt 8 traffic-leader: po G-1059 para znajduje się na ziarnach 1–11, went0 25,2 m (próg 7,5), went1 12,6 albo 41,3 m (próg 8). Bez zmiany testu.
- 2.12, punkt 7 (tylko pomiar, decyzja użytkownika): Ruska ziarna 2–9 postój 50,8 / 102,6 / 106,0 / 136,9 / 58,2 / 95,5 / 117,0 / 206,6 s, kolizje 0–2; mediana okien trzech ziaren: 102,6 / 106,0 / 106,0 / 95,5 / 95,5 / 117,0, więc okno 7–9 łamie oba limity. Mełgiewska ziarna 2–9 postój 240,4 / 94,8 / 9,5 / 25,6 / 16,4 / 283,4 / 2,2 / 2,6 s (limity 348/338), kolizje 11 / 3 / 1 / 1 / 7 / 4 / 1 / 4 (limit 12). Jeden przebieg ok. 11 s lokalnie.
- 3.12, punkt 7, przyczyna (decyzja użytkownika: wariant 1, ustalić przyczynę). Sonda rozkłada „postój” na auta, ziarna 2–9:
  - **Większość postoju robi gracz.** `drive` stawia gracza 25 m na południe od skrzyżowania, w (1081; 423), na pasie trasy 77 (Ruska na południe, x ≈ 1083). Auta stają przed nim na ok. 3,4 s (`blocked`), potem objeżdżają, a za nimi stoi kolejka. Samo `blocked > 0` to 26–30 s na każdym ziarnie. Z graczem 14 m obok jezdni (x = 1067) postój na ziarnach 2, 3, 4, 6, 7 spada do 0,1–8,1 s (było 51–106 s). Rozrzut 51–137 s brał się z tego, ile aut trasy 77 przyjechało w tej minucie pod gracza; próg mierzył więc ruch zatrzymany przez gracza, a nie korek na skrzyżowaniu.
  - **Prawdziwy zator: G-1081.** Na ziarnach 5, 8 i 9 (z graczem poza jezdnią: 7,8 / 174,6 / 195,3 s) dwa auta stają nos w nos ok. 55 m na zachód od skrzyżowania, w (1026–1034; 461), i stoją do końca minuty. Łuk trasy 76 (s 194–224) biegnie tam na zachód 0,3–0,7 m od pasu trasy 77, która jedzie na wschód; każde z aut ustępuje drugiemu (`giveWayToBody` dla ruchu z naprzeciwka). Ziarno 9: 144 s z 207 s postoju w teście.
  - Wniosek: (1) naprawić G-1081 (osobny PR, symulacja); (2) potem test: gracz poza jezdnią i próg z mediany ziaren albo „żadne auto nie stoi dłużej niż 20 s” w promieniu 60 m, bo to łapie zakleszczenie, a nie zależy od liczby aut pod graczem. Decyzja o (2) po naprawie, z pomiarem.
- Zostają: punkt 7 (przyczyna ustalona 3.12: G-1081 do naprawy, potem zmiana testu), punkty 14–17 (scenariusze i złote liczby związane z ziarnem, bez progu).
