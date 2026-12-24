# Weryfikacja ponowna: ADR-0131 3b runda 2 (szyby, płyty i podszycie, Porsche odchudzone)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md.
Gałąź feat/adr0131-3b-szyby, worktree /home/user/SpinalTap/.claude/worktrees/agent-aeb8483829e4e4921, nowe commity rundy 2: 32c05e02, 3e7c73a9, 7b69041c. Twój poprzedni werdykt: v-0131-3b.md (PRZYJĘTE z zastrzeżeniami, HEAD ad8dfd92). Raport autora r2: 0131-3b-raport-r2.md; bramki: katalog plyty2-gates (7/7), npr-perf 16/16 u autora. Decyzje: grep „0131” w docs/decyzje.md (Porsche w tej samej gałęzi przed scaleniem).
Zmiana r2: Porsche traci 475 trójkątów niewidocznych z ustalonego zbioru oczu (11650 przy limicie 12000); dziury zamyka ciemne podszycie ściany we własnej płaszczyźnie, płyta zostaje tylko na szczelinach; odłamki radiowozu (płyty) zniknęły; ADR: +1 wywołanie na pulę wyglądu.
Sprawdź (tylko to, co zmieniła runda 2):
1. Test zera dziur dla Porsche: pada na starym pliku (3 przypadki), przechodzi na nowym (`pnpm dowod` albo podmiana pliku modelu).
2. Odchudzenie: zbiór oczu, z którego liczona jest widoczność (ulica, kabina, otwarte drzwi, skręcone koła). Czy obejmuje kamery gry: pościg (trzecia osoba za autem i z boku), tryb zdjęć jeśli dotyczy, kamera przy wsiadaniu, auto przewrócone/na boku (ADR-0130 obrażenia, dachowanie). Zrzut albo sonda z kamery spoza zbioru: czy widać brak ściany.
3. Zrzuty z fotela Porsche, Datsuna i radiowozu: ciemne słupki i ramy tam, gdzie wcześniej prześwitywała ulica. Czy to wygląda poprawnie (ramy kabiny), czy jak zasłonięta szyba? Radiowóz wnętrze-bok: czy odłamki zniknęły.
4. Wywołania (noc-ruch 198) i budżety npr-perf: nie powtarzaj e2e, jeśli log autora jest czysty; sprawdź, że migawki npr-perf nie zmieniły się bez obejrzenia.
Nie powtarzaj pełnych bramek; VITEST_MAX_WORKERS=2, z korzenia worktree. Nie edytuj kodu ani rejestru.
Werdykt (PRZYJĘTE / NIE PRZYJĘTE, do 1500 znaków) do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0131-3b-r2.md.
