Weryfikacja zmiany (change-verifier): ADR-0116 etap 6g, blokada radiowozu na poziomie 3. Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-add3e6d3e158bd6e7, gałąź feat/adr-0116-6g-blokada, HEAD 14e5a897. Gałąź zawiera już 6f z poprawką cda83edf, która jest osobno w weryfikacji rundy 2. Bazą 6g jest cda83edf: oceniaj tylko diff cda83edf..HEAD. Raport autora: scratchpad/blokada6g-raport.md, bramki autora: scratchpad/blokada6g-gates. Orkiestrator po scaleniu puścił bramki: OK 7/7.
Specyfikacja: ADR §5 „Blokada (poziom 3)” i „Wykonanie (etap 6g)”. Szukaj powodów, by NIE przyjąć:
1. Dowód: mutacje docs/mutacje/feat-adr-0116-6g-blokada.json (28/28), testy police-block* z obu stron progów (120/250 m, ranga, poprzeczne ustawienie).
2. Poza kadrem: czy kryterium `watched` naprawdę wyklucza blokadę w kadrze. Autor przyznaje, że obrót (ok. 3 s) bywa widoczny z mniej niż 156 m: oceń, czy to blokuje.
3. Stan: flaga `tessen-block:` znika, gdy graczka minie blokadę, zawróci, zjedzie albo dojedzie pierwsza. Czy jednostka nie utyka w żadnym z tych stanów i czy przetrwa zapis i wczytanie.
4. Interakcja z PIT: `pitHunt` wyklucza jednostkę blokady. Czy podjazd PIT innej jednostki nie wjeżdża w stojącą blokadę.
5. Ruch: czy auta ruchu stają przed blokadą (istniejąca reguła); krótka sonda z ruchem `on`, jeśli tania.
6. Determinizm i brak Math.random/czasu; złoty hash bez zmian.
Załoga schodząca 18 m z jezdni jest już w rejestrze jako G-1837, nie licz jej jako blokującej.
Nie edytuj kodu ani rejestru, limit ok. 15 min. Werdykt PRZYJĘTE albo NIE PRZYJĘTE zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-6g.md (do 1500 znaków) i podaj ten sam tekst w odpowiedzi.
