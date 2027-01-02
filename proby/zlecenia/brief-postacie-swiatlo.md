# Czysty obraz postaci: poświata miasta, okruchy cienia, linia włosów (G-2396, G-2401, G-2398)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). Wpisy czytaj z rejestru: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2396` (i pozostałe). Cieniowanie postaci przyjął użytkownik: ma wyglądać jak dziś poza tymi błędami.

## Zakres, każdy glitch osobny commit i test, który pada bez zmiany
1. G-2396: szyld za głową świeci na skórze, bo `GlowLayer` (`renderer/stage.ts:84`) rysuje tylko `addIncludedOnlyMesh` i nie zna postaci. Zacznij od wzorców: zasłanianie poświaty przez głębię (occluders w GlowLayer/HighlightLayer, `customEmissiveColorSelector` z czernią, `depthRenderer`), sprawdź kod i dokumentację Babylona w tej wersji. Zmierz dwie drogi i wybierz tańszą: (a) postacie rysowane na czarno w przebiegu poświaty tylko, gdy stoją przed świecącą bryłą, (b) poświata w złożeniu maskowana istniejącym buforem głębi i znakiem postaci z `npr/figure-line.ts` (bez nowego rysowania siatek). Uwaga przy (b): poświata przed postacią (szyld bliżej kamery) ma zostać. Broń, laser i wszczepy świecące na samej postaci świecą jak dziś. Dotyczy też aut i brył tłumu tylko wtedy, gdy wychodzi za darmo.
2. G-2401: okruchy cienia własnego na gładkiej skórze (`SHEET_LOOK.own` w `npr/toon-shader-light.ts:35`, linie 155-160). Jedna próba z progiem 0,3 usunęła je na udzie. Sprawdź na Seki, Morim, Kaito, Hanie, Kurosawie i przechodniu, 10:00, 13:00, 16:00 i w nocy, że cień ręki na tułowiu, brody na szyi i włosów na twarzy zostaje. Jeśli 0,3 coś zabiera, lepszy jest przesunięty odczyt mapy cienia wzdłuż normalnej (normal offset) niż sam próg. Ciało Seki z rysunkiem: tylko do oglądania, /root/wzor-seki/e14a2/pod-po.vrm (nie kopiuj do repo, S, PR-a ani zdjęć na GitHubie); w teście użyj gładkiej bryły.
3. G-2398: piksel nieba (głębia <= 0) liczony jako miasto w `npr/figure-line.ts`; do tego trzy drobne miejsca bez testu z tego wpisu.

## Przyjęcie
- G-2396: kadr Moriego z 1,3 m z profilu na Rynku, look=full i look=full,elewacje, z neonem za głową i bez: jasność skóry rośnie najwyżej o 5/255; sama poświata obok sylwetki bez zmian (różnica najwyżej 2/255 ponad 20 px od postaci).
- Koszt na `high` i `low` zmierzony (`?koszt=` albo istniejący pomiar, po pięć biegów naprzemiennie); na `low` najwyżej +0,5 %, liczba wywołań rysowania na `low` bez zmian (limity w tools/perf-budgets.json bez podnoszenia). Gdy się nie da, `low` zostaje jak dziś, z liczbą w raporcie.
- Bez `?shading` i w `?shading=dawne` bez błędów kompilacji; każda jakość.
- Arkusz S/pm/postacie-swiatlo/ark.png: przed | po, sześć par (Mori z neonem ×2, udo albo gładka bryła, Seki w dzień, Hana w nocy, włosy na tle nieba). Obejrzyj go sam przed oddaniem.
- Zmienione migawki e2e wymień w raporcie (odświeża je orkiestrator z CI).

## Kolizje i maszyna
Gałąź fix/postacie-swiatlo z main 818a0e8c2 albo nowszego. Nie ruszaj modeli, klipów ruchu (trwają 5a, E14j) ani map cienia ciała Seki (E14a2). Jedna przeglądarka naraz, najwyżej 6 kadrów w przebiegu, para zdjęć przez GitHuba (docs/agenci-kroki/zdjecia.md) dopiero po pushu orkiestratora: lokalnie wystarczy podgląd S/podglad-zywo.md.
