Weryfikacja zmiany (change-verifier): G-1846, projektor kina na wózku przed Centrum Kultury tylko w czasie seansu. Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Worktree autora (tylko do odczytu): /home/user/SpinalTap/.claude/worktrees/agent-a1557008fcbd93862, gałąź worktree-agent-a1557008fcbd93862, HEAD d135edcc, baza 7313bc362fb76e54a6265a7e9d8d95ea2bb97d48. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1846-raport.md, bramki autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1846-gates. Wzorzec: G-1830 (leżaki, scalone w #1965).
Szukaj powodów, by NIE przyjąć:
1. Dowód: ck-stage-projector padał bez zmiany, przechodzi z nią; mutacje docs/mutacje/g1846.json 16/16 (dwie równoważne: 5a, 5d; oceń uzasadnienie).
2. Autor odwrócił asercję w packages/engine/test/ck-stage.test.ts, która wymagała projektora w wieczór holo. Sprawdź w ADR-0111 (§3, program placu) i docs/decyzje.md (grep „kino”, „holo”, „Centrum Kultury”), czy projektor w wieczór holo był zamierzony; jeśli tak, to zmiana psuje zachowanie.
3. Czy coś innego korzystało z siatki ck-stage-props (nazwa zmieniona na ck-stage-projector): grep w engine, app, e2e, narzędziach zrzutów i budżetach rysowania.
4. Przejścia: koniec seansu o 0:00, wczytanie gry w trakcie seansu, przeskok czasu (sen) przeliczają widoczność w następnej klatce, jak w G-1830.
5. Kinooperator w sim (rola w programie) dalej stoi przy wózku w seansie i nie stoi przy pustym miejscu poza seansem.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE zapisz w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-g1846.md, raport do 1500 znaków. Nie edytuj kodu ani worktree autora. Limit ok. 15 min.
