# Krytyka ocen ADR i propozycji wyróżników (notatki, 22.12)

Stan: checkout 1429e6f0, origin/main bdee88c6. Rejestry: /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs.
Tylko odczyt, bez testów, buildów i uruchamiania gry. Pełna lista uwag jest w raporcie oddanym skryptowi.

## ADR-y: co zmienić w ocenach
- 0089: cel tempa walki zostaje (0089:152, decyzja 17.11); 7b dopiero po ocenie w grze (decyzje.md:255, 474).
- 0132: pilot Kurosawa i odłożenie wampirów cofa odpowiedzi z 19.12 (0132:7-15).
- 0135: odmiana jest (pkt 1, decyzje.md:531-532); „polecenia” zmieniają przyjęty wariant.
- 0136/0133: H3 scalony (#2010); „radiowóz zawsze hamuje” rozstrzygnięte 22.12; światła po P3 (decyzje.md:365).
- 0116: brak punktu o mgle (decyzja 19.12, G-1588); G-1839 ma status „nie odtwarza się, zamknąć z G-1858”.
- 0102: Ren osiągalny (alchemia-pavilion.test.ts:44); niedostępna torba (431,3; -2,7), S3, brak wpisu w rejestrze.
- 0046, 0121: żywe reguły (CLAUDE.md:3, :38), nie do archiwum.
- 0121, dziennik kontekstu (mediana startu tys., w nawiasie ostatnie 40): feature-builder 55,2 (45,8) przy budżecie 30; change-verifier 33,1 (39,5) przy 20; glitch-fixer 24,8 (37,3) przy 30; lublin-rozrost 36,8 (31,5) przy 40; topography-curator 18,9 przy 20.
- 0031: gotowy jest tylko H1 po #2017; H5 po #2016; reszta bez decyzji.
- 0091: etap 8 zrobiony (crime-report.ts:36), E7 czeka na użytkownika (decyzje.md:474).
- 0081, 0123, 0093: zamknięcie wymaga słowa użytkownika.
- 0064: inscription ma 32 obiekty bez powtórzeń (policzone w data/osm), pozycje 7, 8 i NID do backlogu.
- 0075: pkt 7 ADR-0132 (0132:70) opiera się na ragdollu, odnotować.
- 0084: rozbryzgi deszczu już są (atmosphere.ts:453).
- 0060, 0086, 0114, 0110, 0131: oceny co do stanu trafne.

## Propozycje: policzone i znalezione
- Jezdnie z co najmniej dwoma pasami w jednym kierunku: 12,1 z 30,5 km osi jezdni w data/osm (tag lanes/oneway).
- Szukanie: 20/30/40 s na poziom (core/src/crime/rules.ts, HEAT_SEARCH_SECONDS).
- Akt I bez czytania: 104 do 275 s (docs/plany/trasa-2h.md).
- Inne gry: Driver Parallel Lines (czyste auto), Kingdom Come 2 (świadkowie pamiętają), mod do RDR2 (wspomnienia zabitych NPC), Remember Me.
- Czechowicz: druk pośmiertny 1959, emisja radiowa w 1934 niepotwierdzona w programach (Teka KUL).

## Ranking
1 Wspomnienie świadka, 2 Golem zna jutro, 3 Smak nie kłamie, 4 Nocny Trybunał, 5 Przepisowa ucieczka, 6 Golem odmawia,
7 Lublin 2026 pod neonem, 8 Poemat na Yoru FM, 9 Latarnia, 10 Oświadczenie sprawcy, 11 Szelki spadły,
12 Przejmij moją ucieczkę, 13 Korytarz życia, 14 Lina Sztukmistrza.
