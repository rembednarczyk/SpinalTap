Weryfikacja zmiany (change-verifier): ADR-0116 etap 6f, podjazd radiowozu na pozycję PIT.
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw).
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-a7164b5a9d86f1917, HEAD 0f91c945, baza origin/main (6e scalony jako #1952).
Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pit6f-raport.md.
Sprawdź, szukając powodów, by NIE przyjąć:
1. Dowód: nowe testy padają bez zmiany i przechodzą z nią; mutacje (docs/mutacje/feat-adr-0116-6f-pit-podjazd.json, 28/28) i nowy test police-pursue-look łapią BEND_STEP i PASS_LOOK.
2. Refaktory w plikach 6e (pitHunt/pitCars/axesOf z police-pit.ts, stepPit zwraca fazę; steerAt/speedTo/lookAhead z pursue w police-driver.ts) nie zmieniają zachowania: testy 6e zielone, złoty hash bez zmian.
3. Wybór jednostki „pierwsza po id w zasięgu 40 m”: czy dwie jednostki nie podjeżdżają naraz, czy jednostka nie oscyluje (wchodzi i wychodzi z podjazdu co krok) na granicy 40 m albo przy zmianie pasa.
4. Determinizm: bez Math.random/Date.now, kolejność po id; poziom 2 nie podjeżdża.
5. Ruch z naprzeciwka: krótka sonda, czy podjazd na przeciwny pas nie wjeżdża czołowo w auto (autor tego nie sprawdził).
Kolizje: nie edytuj kodu ani rejestru; własne sondy w scratchpadzie. Limit ok. 15 min.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE z uwagami do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-pit6f.md (do 1500 znaków), ten sam tekst w odpowiedzi.
