## Co
`pnpm sluch <plik albo początek nazwy>` mówi, co w nagraniu słyszą dwa lokalne modele: CLAP wybiera najbliższy opis (18 wbudowanych, własny przez `--opis`), AST podaje etykiety AudioSet. Decyzja z 1.01.2027: modele instaluje skrypt startowy środowiska chmurowego w `/opt/sluch`, tylko dla tego repozytorium. Nagrania nie opuszczają maszyny.

## Po co
Agent nie słyszy dźwięku, więc pięści z nagraniem ostrza (G-2353) wyszły dopiero w grze. Narzędzie łapie dźwięk niepasujący do zdarzenia. Nie ocenia, czy brzmi dobrze.

## Sprawdzone
- 23 dźwięki gry o znanym pochodzeniu: 17 trafień od razu, 19 w pierwszej trójce. Myli krótkie stuki (krok, szkło, młotek).
- Autotest spektrogramów bez modeli działa w CI z samym numpy.

## Niesprawdzone
Skrypt startowy w świeżej sesji: jego polecenia przeszły w tej.
