# G-2042: mniej pamięci i odśmiecania, krótsze najdłuższe klatki
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/pamiec, gałąź perf/pamiec-miasta z origin/main. Praca LEKKA: jedna przeglądarka naraz, przez seki-heavy.
Kontekst: `docs/adr/0079-urzadzenie-docelowe-i-apk.md` (sekcje „Skąd ten czas”, drugi pomiar), `docs/plany/odchudzanie-miasta.md` wiersz „Zacięcia (G-2042)”, wpis G-2042 (`cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2042`, tylko odczyt). Na telefonie użytkownika zdarzają się klatki 140-850 ms bez nowych programów, buforów i tekstur; na maszynie pełne odśmiecanie sterty 1,2-1,8 GB daje takie same.

## Krok 1. Pomiar (najpierw, do ok. godziny)
Gra zbudowana z main, Chromium z Playwright, `?quality=high&crowd=off&look=full,elewacje` i osobno bez `look`; Rynek 20:00 i marsz Krakowskim 60 s.
- Sterta JS po starcie i po marszu: co ją zajmuje (heap snapshot albo sampling z CDP `HeapProfiler`, podział na: geometria miasta, tabele treści, klipy, modele, reszta). Osobno pamięć buforów poza stertą.
- Alokacje na klatkę na postoju i w marszu (`HeapProfiler.startSampling` albo `Performance`/tracing `v8.gc`): dziesięć największych miejsc z plikiem i funkcją.
- Odśmiecanie: liczba i długość pełnych i małych przebiegów na minutę, najdłuższa klatka, i ile z klatek ponad 50 ms pokrywa się z odśmiecaniem.
Zapisz S/pamiec/pomiar-przed.md. **Gdy pomiar obali domysł** (odśmiecanie nie tłumaczy długich klatek), napisz to wprost, wskaż, co je tłumaczy, i napraw tamto, jeśli mieści się w PR do ok. 600 linii; inaczej oddaj sam pomiar z propozycją.

## Krok 2. Naprawa największych pozycji
Kolejność według pomiaru, nie według tej listy. Kandydaci: geometria kafli i zapieczonych fasad trzymana w zwykłych tablicach po wysłaniu do karty (typowane tablice albo zwolnienie; uwaga na utratę kontekstu WebGL, `tilesAt`, kolizje i skanery, które czytają siatkę); duże tabele treści jako obiekty; obiekty tworzone co klatkę (wektory, tablice, domknięcia) w postaciach, sprężynach, strumieniu kafli i HUD-zie.
Cel: sterta po starcie co najmniej o 25 % niższa albo alokacje na klatkę co najmniej o połowę niższe; najdłuższa klatka marszu krótsza niż przed; żaden inny pomiar gorszy o ponad 3 %.

## Warunki
Obraz co do piksela bez zmian (te same kadry, szum zmierzony parą tego samego commitu). Symulacja i złote ślady bez zmian. Zwolnienie danych nie może popsuć: utraty i odzyskania kontekstu, zmiany jakości w trakcie gry, nowej gry po końcu poprzedniej, zapisu i wczytania w innej dzielnicy. Każde z tych przejść ma test albo opisaną próbę w przeglądarce. Limity `tools/perf-budgets.json` się nie podnoszą.

## Dowód
Tabela przed i po z tym samym narzędziem (trzy przebiegi, mediana). Zapadka: test, który pada, gdy zmierzone miejsce znów zacznie trzymać dane albo alokować co klatkę. Skrypt pomiaru, jeśli przyda się później, jako `tools/` z testem i `--help`, inaczej tylko w S. Mutacje docs/mutacje/pamiec-miasta.json z `--auto-linie`, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-pamiec.md: „Część G-2042” w osobnym akapicie, nie „Naprawia” (domyka dopiero pomiar na telefonie); wiersz wyniku w `docs/plany/odchudzanie-miasta.md`; w changelog.d bez obietnicy o telefonie.

## Kolizje
`karp` zmienia `renderer/{prop-views,koi-*}.ts`, `renderer/koi-carp` i `npr/toon-material-factory.ts`; `lezacy2` `renderer/clips` i ubrania (`cloth-under`, `skin-under`); `mori-atlas` `tools/blender` i `renderer/model-*.ts`; ściany dzielnic (wkrótce) `npr/wall-*.ts`, `mapcity/facade2077`. Omijaj te pliki albo opisz zmianę. Rejestru nie edytujesz.
