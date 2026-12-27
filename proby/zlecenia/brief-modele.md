# Paczka glitchy: model postaci po nieudanym pobraniu (G-1940, G-576, G-591; dopisany G-1946, jeśli tak nazywa się wpis o broni w FPP z audytu K8, sprawdź w rejestrze)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/modele, gałąź fix/wczytywanie-postaci z origin/main ca94e2a44. Wpisy: `python3 -I tools/rejestry/rej.py show G-NNNN` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Praca LEKKA: NullEngine, bez przeglądarki (z jednym wyjątkiem niżej), jeden proces vitest naraz.
Opis przyczyny i sonda: docs/plany/audyt-kodu-22-12-postacie-kamera.md, K2 i K8.

- **G-1940 (S3):** `donorsOf` w `packages/engine/src/renderer/character-models.ts` zapamiętuje odrzuconą obietnicę dawców ubrań. Jedna zgubiona odpowiedź serwera zostawia postacie tła bez modelu do końca sesji, a każde ponowienie zostawia w punkcie (0, 0, 0) włączony egzemplarz modelu. Awaria samego pliku dawcy daje po cichu trwale krótszą listę dawców.
- **G-576 (S4):** `donorsOf` po `setManifest` wpisuje dawców starego manifestu.
- **G-591 (S4):** `setManifest` z innym manifestem zostawia pliki starego w pamięci.
- **Broń w FPP (audyt K8, `view-weapon.ts:54-63`):** po nieudanym pobraniu brak ponowienia. Napraw, jeśli da się użyć tej samej zasady ponowień co w `ModelLibrary` i `retry`; gdy wymaga to większej przebudowy, opisz i zostaw.

Szukaj wspólnej zasady: nieudane pobranie nie zostaje w pamięci na stałe, ponowienie idzie jedną drogą i w jednym rytmie, a każdy gotowy egzemplarz ma właściciela, który go zwalnia. Przejrzyj inne pamięci obietnic w `packages/engine/src/renderer` i `src/audio` (mapy i pola trzymające Promise) i zrób tabelę: plik, co się dzieje po awarii, czy wraca. Napraw tylko te z tej paczki, resztę zgłoś.

## Czego pilnować
1. Ten sam wygląd zawsze nosi to samo ubranie (ADR-0076 §3, G-560). Postać z niepełną listą dawców nie może ubrać się inaczej niż z pełną: albo czeka, albo zostaje przy figurze zastępczej do ponowienia. Opisz wybór i jego skutek dla gracza, także gdy dawca nie wróci nigdy.
2. Postać, która zniknęła albo zmieniła wygląd w czasie czekania, nie dostaje modelu i nic po sobie nie zostawia (egzemplarz, tekstury, budżet wyglądów `giveBack`, licznik `modelCounts`).
3. Bez zalewu żądań: przy długiej przerwie w sieci liczba żądań na plik w minucie nie większa niż dziś.
4. Zwykłe wczytywanie bez awarii: te same pliki, ta sama kolejność, ten sam wygląd, bez dodatkowej pracy na klatkę.

## Dowód i warunki
1. Osobny commit na glitch, najpierw test, który pada: awaria raz, trzy razy i na stałe; awaria pliku własnego i pliku dawcy; zniknięcie postaci w trakcie; zmiana manifestu w trakcie. Licz egzemplarze i siatki w scenie przed i po.
2. Testy nie pytają o rozmiar postaci, więc pomijaj obrys skóry (`skipSkinnedBounds` w `packages/engine/test/game-models.ts` wchodzi z PR #2119; do tego czasu weź go z gałęzi fix/przerwana-scena przez cherry-pick commita e593952a1). Nowy test najwyżej 50 % limitu 20 s w CI, które jest 3,5-5 razy wolniejsze.
3. Mutacje w docs/mutacje/wczytywanie-postaci.json, `--ci` (S/mutacje-ci.md).
4. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, raz, na końcu; do tego wszystkie testy `packages/engine/test/model-*` i `character-*` (bramki biorą tylko 40 najbliższych).
5. Opis PR: S/pr-modele.md, bez nagłówka z tytułem, pierwszy wiersz „Naprawia: …”, stopka jak w S/pr-breach.md; plik w changelog.d.

## Pomiar dodatkowy, bez zmiany kodu (G-622)
Loader Babylona liczy na procesorze obrys każdej siatki ze szkieletem (`refreshBoundingInfo(true, true)`), a każdy klon liczy go znowu. W NullEngine to ponad połowa czasu wczytania obsady. Zmierz jednym przebiegiem prawdziwej gry w Chromium (przez seki-heavy, najwyżej 5 min), ile milisekund zajmuje to przy starcie w Neon Koi i przy pojawieniu się nowej postaci, i jaki jest najdłuższy pojedynczy blok na głównym wątku. Napisz, kto w grze czyta ten obrys (odrzucanie poza kadrem, cienie, skaner) i co by się stało bez niego. Tylko raport.

## Kolizje
Próba tułowia (worktree tulow) zmienia `character-models.ts`, `character-views.ts` i `character-rig.ts`; jest próbą i może nie wejść, ale trzymaj zmiany małe i w jednym miejscu. Nogi (worktree nogi): `character-animation.ts`, `clips/*`. Otwarte PR-y: #2119 (sceny i testy modeli), #2120 (ui). Rejestru nie edytujesz; znaleziska poboczne w raporcie. Maszyna ma mało wolnej pamięci: nie puszczaj równolegle typecheck i testów.
