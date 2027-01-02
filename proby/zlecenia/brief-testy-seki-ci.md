# Testy modelu i kroju Seki naprawdę działają w CI (G-2397, G-2399)

Zasady: `brief-rules.md` (pierwszeństwo). Worktree `seki-testy-ci`, gałąź `fix/seki-testy-ci` od origin/main. Dwa glitche, osobne commity.

## G-2397 (najpierw)
Maszyny CI nie mają numpy, scipy i Pillow, więc `tools/blender/test/{wardrobe,base-layer}.test.ts` i inne testy w Pythonie z tymi bibliotekami są pomijane, a wynik jest zielony.
1. Spisz, które testy Pythona (`tools/**/*.test.ts`, `tools/blender/characters/test/*.py`) sprawdzają obecność bibliotek i się pomijają; ile trwa każdy lokalnie.
2. Osobna praca w CI (albo krok w istniejącej, co krótsze), która instaluje przypięte wersje (te same co lokalnie: sprawdź `python3 -c "import numpy, scipy, PIL"`; plik `requirements` z sumami `--require-hashes`, pamięć podręczna pip), i uruchamia te pliki tylko wtedy, gdy zmieniły się `tools/blender/**`, `packages/app/public/models/**`, `tools/animations/**` albo sam ten plik pracy. Użyj dzisiejszego wykrywania zmian („What changed”), nie pisz nowego.
3. W tej pracy brak biblioteki ma dawać czerwony wynik, nie pominięcie (zmienna środowiskowa, którą czytają testy). Lokalnie bez bibliotek zostaje pominięcie z jednym zdaniem w dzienniku.
4. Blender: w CI go nie ma. Testy, które go wołają, zostają pominięte z powodem; wypisz je w raporcie. Budowa Seki (`build.py`) działa bez Blendera, sprawdź.
5. Czas pracy: cel do 5 min razem z instalacją, limit 10. Podział na równoległe części, gdy trzeba. `test_game_file_is_this_build` (~100 s budowy) ma działać: to on pilnuje, że plik gry powstał z kodu. Jeżeli wynik budowy różni się bitowo na innej maszynie (procesor, wersja numpy), STOP: zmierz różnicę i opisz, nie luzuj porównania sam.
6. Dowód: na gałęzi pomocniczej albo przez cofnięcie poprawki z e8f00e775 praca pada, na HEAD jest zielona. Mutacje plików Pythona przez `pnpm mutacje --ci`: czy dziś też są ślepe? Jeśli prosto się da, dołóż te same biblioteki; jeśli nie, zapisz w raporcie.
7. Wymagana praca w warunkach scalania: `merge-pr` i `ci:wait` liczą wszystkie prace, więc nowa wchodzi sama; sprawdź, że pominięta praca nie blokuje scalenia PR-a bez zmian w modelach.

## G-2399
Siedem miejsc kroju bez testu (`rej.py show G-2399`): `fork()` bez działania, pas z klamrą wciągnięty do kurtki (próg 1.1 w `made`), dół kurtki `low - .003`, wnętrze w `lined` z odwróconymi trójkątami, podeszwa z wnętrzem (próg .05 w `boots`), kieszeń uda nie odsuwa się ze spodniami (`legwear`), wnętrze cholewki 10 mm zamiast 50 mm. Test w `test_wardrobe.py` na każde, próg z obu stron, lista mutacji `docs/mutacje/g2399.json`. `test_waist_keeps_its_distance` ma 0,04 mm zapasu: opisz, skąd, nie zmieniaj progu.

## Kolizje
Gałąź `feat/adr0132-e14a2-rysunek` zmienia `seki/{bodylines,baselayer,wholebody}.py` i `seki.vrm`; nie ruszaj tych plików. Model i figura Seki bez zmian.

## Raport
Lista testów, które teraz naprawdę działają w CI, z czasami; co zostało pominięte i dlaczego; adres przebiegu CI z dowodem. Opis PR: `pr-testy-seki-ci.md`.
