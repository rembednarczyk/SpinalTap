Etap ADR-0116 6g: blokada radiowozu na poziomie 3 (repo Seki Senshi, pakiet sim).
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw).

Start: w swoim worktree utwórz gałąź `feat/adr-0116-6g-blokada` od lokalnej gałęzi `worktree-agent-a7164b5a9d86f1917` (etap 6f, HEAD 0f91c945, jeszcze nie w main, w weryfikacji). Jeśli weryfikator 6f zażąda poprawek, orkiestrator scali je do twojej gałęzi przed PR; ty nie ruszaj logiki podjazdu PIT poza tym, czego blokada wymaga.

Specyfikacja: docs/adr/0116-*.md §5 „Blokada (poziom 3)” (linia ok. 162) i poziom 3 (linia ok. 154: dwa radiowozy w pościgu z PIT, jeden w blokadzie). Sekcje „Wykonanie” 6c–6f mówią, jak działa pościg, kolumna, ranga i PIT. Zakres:
- jedna jednostka poziomu 3 (wybór deterministyczny, po id, nie ta z PIT) jedzie A* do skrzyżowania na przewidywanej trasie graczki w aucie, 120–250 m przed nią i poza kadrem (kryterium kadru jak w istniejącym kodzie spawnu/LOD, nie wymyślaj nowego);
- staje w poprzek pasa tylko na jezdni z miejscem; załoga wysiada i stoi za radiowozem jak za osłoną (użyj istniejącej osłony/wysiadania);
- ruch staje przed blokadą istniejącą regułą (sprawdź, że staje, nie dopisuj nowej);
- gdy graczka zmieni trasę albo minie blokadę, jednostka wraca do pościgu (bez stanu, który utknie);
- zapis w trakcie dojazdu do blokady i w blokadzie; determinizm (deriveRandom, bez Math.random/czasu).
Pomiar: na trzech scenach (np. proste z 6f z dojazdem do skrzyżowania) mediana trzech ziaren: czy blokada stoi przed graczką, zanim ona dojedzie, w jakiej odległości i czy poza kadrem; poziom 2 bez blokady.
Dowód (`pnpm dowod`, baza gałąź 6f), mutacje z plikiem docs/mutacje/feat-adr-0116-6g-blokada.json (każdy próg ×0,5 i ×3) i `--auto-progi`. Sekcja „Wykonanie (etap 6g)” w ADR, changelog.d.
Kolizje: równolegle pracują: G-1831 (tools/glitch-scan/test/*, czasy testów skanu), G-1668 (tools/glitch-scan/test/sign-cornice.ts, facade-solids.ts, engine canyon-signs). Nie dotykaj ich plików. Złoty hash zmieniaj tylko, jeśli naprawdę musi (zgoda na hash dla trwających ADR-ów jest), z regułą w commicie.
Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z katalogu głównego worktree). Nie kończ, dopóki każda bramka nie da wyniku. Tylko nowe commity, bez pusha, bez edycji rejestru. Raport do 1500 znaków, też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/blokada6g-raport.md.
