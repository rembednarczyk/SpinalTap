# G-2253: kamienice z rejestru zabytków bez śladów zużycia
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/zabytki, gałąź fix/zabytki-bez-zuzycia z origin/main. Praca LEKKA (bez przeglądarki poza najwyżej 6 kadrami).

## Stan
Reguła P3a-3 (`docs/plany/elewacje-2077.md`, ADR-0143): na zabytkach stan ściany 0. Znacznik zabytku w danych mapy ma tylko część domów; około 70 innych (Grodzka, Rynek, Rybna, Krakowskie Przedmieście) ma adres w rejestrze NID, ale dopasowanie skryptem z #2194 jest przybliżone. Pełny wpis: `awk` po `### G-2253` w `docs/glitches.md`; decyzje o warstwie 2077 na zabytkach: ADR-0143, `docs/decyzje.md` (grep „zabytk”).

## Zakres
1. Lista adresów z rejestru z odwzorowaniem na budynki w danych (id drogi OSM), z podaniem źródła i pewności. Wątpliwe osobno, nie zgaduj. Dwa domy ze wpisu sprawdź pierwsze.
2. Znacznik w danych mapy tam, gdzie dopasowanie jest pewne; generator, nie ręczna edycja plików generowanych (reguły `docs/reguly-twarde.md`, tabele i skróty przeliczone narzędziem).
3. Test listy: każdy dom z listy ma stan 0 na wszystkich ścianach, a sąsiad spoza listy zachowuje dzisiejszy. Sprawdź, co jeszcze czyta ten znacznik (reklamy, nadbudowy, wielkie okna, napisy, warstwa 2077) i opisz każdą zmianę wyglądu; niczego poza śladami zużycia nie zmieniaj bez wypisania tego w raporcie.

## Kolizje
Zmiana `zdobienia` (p3a3-c) pracuje na `renderer/mapcity/facade2077` i frontach czternastu domów: nie ruszaj tych plików. Rejestru glitchy nie edytujesz; propozycje do `docs/topografia.md` oddaj w raporcie dla kuratora.

## Koniec
Bramki zielone, `pnpm dowod`, mutacje `--auto-linie`, opis PR w S/pr-zabytki.md (do 1500 znaków), wpis w `changelog.d/`. Po Tobie zmianę ocenia kurator topografii.
