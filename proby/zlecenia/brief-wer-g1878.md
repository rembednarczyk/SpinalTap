# Weryfikacja: G-1878 i G-1881 (zapis po błędzie bazy)
Worktree autora (tylko odczyt): /home/user/SpinalTap/.claude/worktrees/agent-a2c7f0b6f061ff13a, gałąź fix/g1878-zapis-po-bledzie, HEAD c3b74871, baza 1429e6f0. Zlecenie: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-g1878.md, raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1878-raport.md (twierdzenia do sprawdzenia). Własny worktree w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad, usuń po pracy; VITEST_MAX_WORKERS=2, bez pełnych bramek.
Werdykt osobno dla każdego glitcha: PRZYJĘTE albo NIE PRZYJĘTE. Szukaj powodów, by nie przyjąć:
1. Testy autora padają na plikach z main, przechodzą ze zmianą.
2. Własne przypadki: błąd pierwszego otwarcia, zerwanie w trakcie zapisu i w trakcie odczytu, dwa zapisy naraz przy zerwaniu, druga karta (versionchange, blocked), brak miejsca (QuotaExceeded), trwała awaria przez 20 minut gry: ile prób, ile komunikatów, czy gra się nie przycina.
3. Dobry slot nigdy nie zostaje nadpisany pustym ani skasowany; po ponownej próbie zapis ma treść z właściwej gry (nowa gra zaczęta w trakcie ponowienia; wczytanie w trakcie).
4. „nie odczytano” nie pokazuje się przy zwykłym braku zapisów; „Spróbuj ponownie” działa klawiaturą, padem i dotykiem; okno mieści się przy 667 × 375; teksty pl i en są poprawne.
5. Autozapis po udanym ponowieniu nie dubluje się; ukrycie karty (#2002) dalej działa; pauza i czekanie.
6. Próbne scalenie ze świeżym origin/main (jest tam nowy strażnik god objectów: pnpm exec vitest run tools/code-health/test/god) i z origin/fix/g1951-okna-hud (#2017): konflikty i testy dotkniętych plików.
Raport do 1500 znaków, też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wer-g1878.md.
