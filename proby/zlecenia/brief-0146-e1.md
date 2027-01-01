# ADR-0146 etap 1: próba generatora dźwięków, gra bez zmian
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). ADR: docs/adr/0146-generator-dzwiekow.md na gałęzi rejestr-1374 (`git show origin/rejestr-1374:docs/adr/0146-generator-dzwiekow.md`). Pełny research: S/dzwieki/r.json (`.found[]`, `.checks[]`, `.critic`), czytaj tylko tematy „pojazdy”, „bron-i-uderzenia”, „technika-przegladarki”. Worktree `dzwieki-e1`, gałąź feat/adr0146-e1-proba z main f9304ab1d (#2258 i #2259 już są).

## Polecenie użytkownika (1.01)
Generator ma znać budowę samochodu i silnika i z niej robić dźwięk; podobnie broń, uderzenia i wszystkie dźwięki gry. Etap 1 sprawdza, czy to brzmi dobrze. Gra nie zmienia ani jednego dźwięku.

## Zakres
1. `packages/engine/src/audio/gen`: czyste funkcje `(karta, parametry, ziarno, sampleRate) → Float32Array`, bez WebAudio, Babylona, Math.random i Date. Własne sin i exp, żeby skrót próbek był ten sam w Node i Chromium.
   - uderzenie: tony własne z wymiaru, grubości i materiału, czas styku z masy i twardości, reszta szumowa
   - silnik: osobna faza cylindra, kąty zapłonu, osobny rezonator na rurę wydechu i wspólna rura, szum zależny od momentu. Z równań, nie z kodu PTR (CC BY-NC).
   - obroty: wentylator (łopaty, obroty, kanał) i dron (wirniki)
2. `tools/dzwieki` i `pnpm dzwieki proba --out <dir>`: liczy pliki, mierzy poziomy, skleja nagrania „przed, cisza, po” (mp3) i ślepe pary wyrównane głośnością do 0,5 LU, klucz w osobnym pliku, jedna para kontrolna.
3. Wersje:
   - zderzenie 5, 20, 60, 200 kJ: dzisiejsze nagranie / z samej budowy / tony z resztą z nagrania
   - silnik Kozła, ta sama jazda 20 s (jałowy, gaz, trzy biegi, hamowanie silnikiem; obroty i moment z prawdziwego `drivetrain.ts`): dzisiejsza pętla (jak gra, 0,7–2,2) / pętla z pełnym zakresem / model z budowy. Czwarta wersja z korektorem tylko, gdy znajdziesz nagranie CC0 przez cały zakres obrotów; jeśli nie, napisz to i odpuść.
   - model z budowy dodatkowo jako R4, R6 i V8 z wałem krzyżowym
   - wentylator i dron: mały i duży

## Przyjęcie
- skrót próbek taki sam w Node i Chromium; brak NaN, szczyt poniżej 0 dBFS
- zmierzony zapłon zgodny z N·n/120 do 1% w pięciu punktach obrotów; R4, R6 i V8 różnią się rzędami (V8: 0,5, 1,5, 2,5 na osobnych rurach)
- większa energia głośniej i jaśniej; cieńsza blacha wyżej; duży wentylator niżej
- karta rzeczy, której nie użyto do strojenia (np. R5 albo blacha innej grubości), zmienia dźwięk w przewidzianą stronę
- `pnpm sluch` na każdym pliku, wynik w raporcie jako alarm. Nie pisz „brzmi dobrze”: nikt z nas nie słyszy.
- test, że gra nie importuje `audio/gen`; żaden plik w packages/app/public nie przybył
- koszt: ms na sekundę dźwięku w Node, z dopiskiem, że to serwer

## Uwagi
- Bez changeloga dla gracza (gra bez zmian). Nowa paczka tools: wiersz w pnpm-workspace.yaml i `tools/dzwieki: {}` w pnpm-lock.yaml ręcznie; skrypt root z `--help` i `pnpm -s narzedzia --zapisz`.
- Nagrań nie wysyłaj do żadnej zewnętrznej usługi.
- Kolizje: nikt inny nie pracuje teraz w audio; package.json i narzedzia.md mogą zmienić się na main. Nie dotykaj cues.ts ani manifestu.
- Oddaj: pliki mp3 w S/dzwieki/proba/, raport do 1500 znaków, commity bez pusha.
