Weryfikacja zmiany (change-verifier): ADR-0107 etap 3, pad w ekwipunku, sklepie, łupie i kiosku metra.
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw).
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-ae91acc1ebd0b92c4, gałąź feat/adr-0107-etap3-pad-panele, HEAD 3affadbc (po scaleniu origin/main).
Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pad3-raport.md, bramki w scratchpad/pad3-gates.
Szukaj powodów, by NIE przyjąć:
1. Dowód: packages/ui/test/pad-panels.test.tsx pada na plikach z main, przechodzi ze zmianą; mutacje docs/mutacje/adr0107-e3.json 16/16.
2. Suwak ilości w sklepie: granice kupna (min z pieniędzy i miejsca w torbie) i sprzedaży (1..stos), także stos 1, brak pieniędzy, pełna torba; czy kupno n sztuk jako n komend nie kupuje więcej niż powinno, gdy w połowie skończy się miejsce albo pieniądze, i czy dźwięk gra n razy (oceń, czy to blokuje).
3. B w arkuszu zamyka arkusz, nie ekran; fokus nie ginie po zamknięciu arkusza i po kupnie biletu w kiosku.
4. Strzałki z klawiatury przenoszą teraz fokus w sklepie, łupie i ekwipunku: czy nie kolidują z istniejącymi skrótami (np. obrót przedmiotu, ruch postaci przy otwartym panelu).
5. i18n: nowe klucze w en i pl, baza tools/i18n-scan nie rośnie; UI nie importuje engine ani sim.
Kolizje: nie edytuj kodu ani rejestru; sondy w scratchpadzie. Limit ok. 15 min.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE z uwagami do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-pad3.md (do 1500 znaków), ten sam tekst w odpowiedzi.
