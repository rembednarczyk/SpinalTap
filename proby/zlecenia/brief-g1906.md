# Glitche G-1906, G-1907, G-1904, G-1916: cotygodniowe odświeżenie mapy (tools/map-refresh, tools/osm-import, .github)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). Umiejętność glitch-triage. Baza origin/main; zanotuj sha.
Źródło: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/audyt-narzedzia/raport.md, N1, N2, N3, N9. Użytkownik włączył 22.12 w GitHubie „Allow GitHub Actions to create and approve pull requests”, więc po naprawie kroków PR ma się otworzyć.
1. G-1906: map:refresh ma tylko osm-build i osm-props. Potrzebne: osm:build, map:bake:terrain, osm:props z map:bake do punktu stałego (tools/bake-fixpoint.sh). Jedna wspólna lista kroków i jedna wspólna lista tablic wypieku dla map-refresh, map-przelicz i merge-main.sh (dziś `baked` w merge-main.sh); WATCHED_DIRS i `paths` w .github/workflows/map-refresh.yml z tej samej listy. Test, który pada, gdy nowy plik *.generated.ts z wypieku nie jest na liście.
2. G-1907: osm:fetch zapisuje dzielnica po dzielnicy; po zerwaniu zostaje mieszanka. Zapis do katalogu tymczasowego i podmiana po całym pobraniu, tak samo teren; raport „dane z repo” ma być prawdą.
3. G-1916: get() ponawia też zerwane połączenie i przekroczony czas (z odstępem, bez ponawiania po 429).
4. G-1904: `pnpm status` pokazuje wynik i datę ostatniego przebiegu map-refresh oraz gałęzie map-refresh/* bez PR-a (gh api, tylko odczyt).
Czas workflow: 30.11 przebieg przekroczył godzinę. Oszacuj czas z wypiekiem; jeśli limit nie wystarcza, opisz to w raporcie, limitu sam nie podnosisz.
Nie odświeżasz danych mapy w tej zmianie: żadnych różnic w data/ ani w tablicach. Bez pobierania z sieci w testach.
Kolizje: poprawka merge-pr.sh i merge-main.sh orkiestratora (G-1913, G-1908, G-1915) idzie osobno; w merge-main.sh zmieniasz tylko źródło listy tablic, nic więcej.
Dowód: `pnpm dowod`. Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, ≥ 3500 s); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Nie kończ, dopóki każda bramka nie da wyniku. Tylko nowe commity, bez pusha, nie edytuj rejestru.
Raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1906-raport.md.
Dopisek 22.12: merge-main.sh zmienia otwarty PR #2000 (gałąź fix/g1915-merge-main: znacznik ponowienia i nowy test tools/orkiestracja/test/merge-main.test.ts). Test z tego PR-a stawia w repo na niby pliki z listy `baked`; Twoja wspólna lista musi z nim działać. Jeśli #2000 wejdzie w trakcie, dociągnij main.
