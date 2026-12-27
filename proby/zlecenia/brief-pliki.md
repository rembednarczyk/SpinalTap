# G-2129 i G-2130: pliki gry wracają po zerwanym połączeniu
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/pliki, gałąź fix/pliki-po-awarii od main f37462a9d (jest w nim #2122: `model-retry.ts`, zegar `ModelRetries` 5, 10, 20, 40, 60 s na czasie klatek). Wpisy: `python3 -I tools/rejestry/rej.py show G-2129` w worktree rejestr-1374 (tylko odczyt). Praca LEKKA: jeden proces vitest naraz, bez przeglądarki poza jednym krótkim sprawdzeniem na końcu przez seki-heavy.

## Kolejność i osobne commity
1. **G-2129 (S3), spis modeli** `packages/app/src/model-manifest.ts`, używany w `boot-cast.ts`. Po nieudanym pobraniu cała obsada, z Seki włącznie, jest zastępcza do końca sesji. Cel: gra startuje bez czekania dłużej niż dziś, a gdy spis wróci, Seki, mieszkańcy w kadrze i nowi dostają swoje modele tą samą drogą, którą #2122 podmienia figury po awarii pliku. Brak pliku (404) i zepsuty JSON zostają brakiem spisu bez ponowień w kółko: rozróżnij je od zerwanego połączenia i błędu serwera i zapisz wybór.
2. **G-2130 (S4), pozostałe pliki:**
   - `audio/samples.ts`: nieudane nagranie wraca przy następnej prośbie po czasie zegara; kodek, którego przeglądarka nie zna, i 404 zostają na stałe przy syntezie;
   - `vehicle-closeup-files.ts`: to samo dla zbliżeń aut, bez utraty zasady o odpowiedzi na porzucone wczytanie (PR #1347);
   - `city-kit-loader.ts`: elementy miasta; tu najpierw ustal, co widzi gracz dziś i czy miasto da się przebudować bez zacięcia. Gdy przebudowa jest za droga, ponawiaj tylko przed pokazaniem świata i napisz to wprost;
   - `npr/detail-textures.ts`: tekstura wraca przez `onSwap`, nieudana jest zwalniana;
   - `garment-wear.ts` i broń w podglądzie menu: sprawdź, czy #2122 już ich nie naprawił.
Jeden zegar ponowień: użyj `ModelRetries` (zmień nazwę i miejsce, jeśli ma służyć wszystkim), nie pisz drugiego. Bez `Date.now` i `setTimeout` w pętli; app może mieć własny czas klatek.

## Warunki
- Bez zerwania sieci gra zachowuje się jak dziś: te same prośby o pliki, ta sama liczba, ten sam obraz i dźwięk.
- Jeden plik to jedna prośba naraz, ilu by nie czekało; po trwałej awarii najwyżej jedna prośba na 60 s na plik.
- Nic nie zostaje w pamięci po zamknięciu sceny w trakcie czekania; zmiana jakości, nowa gra i wczytanie zapisu w trakcie czekania.
- Stara odpowiedź nie nadpisuje nowszej.

## Dowód
Na każdy plik z listy test, który pada bez poprawki: awaria raz, kilka razy, na stałe, i zamknięcie w trakcie. Nowy test najwyżej 50 % limitu 20 s w CI, które jest 3,5-5 razy wolniejsze. Mutacje docs/mutacje/pliki-po-awarii.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Jedno sprawdzenie w przeglądarce: start z odciętym spisem modeli i jego powrót po kilku sekundach, zrzut Seki przed i po. Opis PR S/pr-pliki.md, pierwszy wiersz „Naprawia: G-2129, G-2130” (tylko w pełni domknięte), stopka jak w S/pr-modele.md; changelog.d; zdanie w ADR-0076 albo ADR właściwym dla pliku.

## Kolizje
Obrys (#2123, `model-library.ts`, `garment-assets.ts`) i próba tułowia (`character-models.ts`). Światło (mgla): `npr/*`, `mapcity/*`; w `detail-textures.ts` i `city-kit-loader.ts` zmieniaj jak najmniej. Rejestru nie edytujesz; znaleziska poboczne w raporcie.

## Dopisek 27.12, 09:59
PR #2124 (światło na bruku i w mgle: `npr/*`, `mapcity/map-city.ts`, `neon-sources.ts`, `babylon-renderer.ts`, `toon-material*.ts`) wchodzi do main. Przed bramkami scal origin/main.
