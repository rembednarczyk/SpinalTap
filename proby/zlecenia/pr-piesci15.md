Pięści w walce: Seki podnosi pięści w TPP, okno walki 15 s po ciosie (polecenie użytkownika 17.12).

- Przyczyna: `CharacterKit.holdInView` brał pięści gracza za pustą rękę, więc `drawn=0` i klipy walki ważyły 0. Symulacja działała.
- `fix(engine)`: `rig.emptyHand = empty && !rig.fists`.
- `feat(sim)`: `struck` zastąpione licznikiem `fistFight`, `FIST_COMBAT_TIME = 15` s. Każdy cios odnawia licznik; opuszczenie pięści albo zmiana broni kończy walkę.
- `feat(sim)`: `render-sync.syncFists` pokazuje pięści dobyte w oknie walki, w gardzie i przy zamachu; cios podnosi je od razu.
- Dokumentacja: ADR-0125 p. 3a, `docs/decyzje.md`, `changelog.d`.
- Testy: `sim/test/fists.test.ts`, `app/test/fists-session.test.ts`, przypadek w `engine/test/empty-hand.test.ts`. `pnpm dowod` dla 3 pakietów, bramki 7/7, złoty hash i zapis bez zmian.
- Poza zakresem: pięści w kadrze FPP (ADR-0125 etap 3).
