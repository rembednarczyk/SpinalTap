Weryfikacja zmiany (change-verifier): podział god objectów H10, rejestr paneli (PR #2003), bez zmiany zachowania. Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-a7268d79dee24f1b6, gałąź refactor/h10-rejestr-paneli, praca autora do 586eb90f, na niej scalone main. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h10-raport.md, bramki: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h10-gates. Opis H10: /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/plany/god-object-hunt-22-12.md.
Szukaj powodów, by NIE przyjąć:
1. Zachowanie: porównaj z kodem na main każdą z dziewięciu list (compose.ts, session-screen.ts) z rejestrem panels.ts, panel po panelu i cecha po cesze. Czy test tabeli sprawdza prawdziwe zachowanie na starym kodzie, czy przepisany rejestr.
2. Kolejność skutków: set() zamyka czekanie przed menu postaci (było odwrotnie). Czy ktoś widzi stan pośredni: subskrypcje sygnałów, zdarzenia, dźwięk, zapis, pauza, wskaźnik myszy.
3. Wczytanie gry, śmierć, ostrzał w dialogu i na stacji metra, wysiadka, telefon przy otwartym oknie: ścieżki poza rejestrem, które dalej mają własną listę paneli.
4. Przygotowanie G-1877 i G-1952: czy cechy zapisują dzisiejsze (błędne) zachowanie i są opisane jako znane błędy.
5. Test tabeli raz padł autorowi pod obciążeniem: czas testu wobec limitu (najwyżej 50%), przyczyna.
6. Znalezisko autora: okno czekania nie blokuje telefonu ani menu postaci (ui/src/phone/phone.tsx:101). Potwierdź w kodzie, czy gracz może otworzyć telefon w trakcie czekania i co się wtedy dzieje.
Maszyna jest obciążona: jeden przebieg naraz, VITEST_MAX_WORKERS=1. Pełne testy i e2e czytasz z CI PR-a.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-h10.md, raport do 1500 znaków. Nie edytuj kodu ani worktree autora. Limit ok. 15 min.
