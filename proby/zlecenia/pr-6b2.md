## Co

ADR-0116, etap 6b2: obława po W-3 przyjeżdża radiowozem, a załoga ściga pieszo po tropie (decyzja użytkownika 13.12). Usunięci piesi Tessen pojawiający się na wejściach ochrony (`sendSquad`, `reroute`, flagi „bez drogi”).

- `huntGoals`: do 3 najbliższych punktów 45–140 m od graczki, z których marsz mieści się w oknie planowania. Jeden radiowóz na dwie osoby oddziału (dyspozytor 5a), flaga `tessen-hunt-car:<id>`, schemat zapisu bez zmian.
- Stare Miasto (prośba użytkownika 16.12): `world/police-deliveries.ts`. Radiowóz wjeżdża trasami dostawczymi (deptak, Rynek, Grodzka, Rybna, Krakowskie Przedmieście) jak furgonetka, spoza wzroku graczki. Postój i cała droga wozu są co najmniej 45 m od niej (`TESSEN_HUNT.minDistance`), dalej załoga idzie pieszo.
- Gdzie nie ma punktu w zasięgu (dach W-3, klinika), oddział przepada i obława próbuje znowu.
- ADR-0116 „Wykonanie (etap 6b2)”, `changelog.d/`, mutacje `docs/mutacje/feat-adr0116-6b2-oblawa.json`.
- Złoty hash bez zmian (7685856c).

## Sprawdzone

- Trzy weryfikacje: PRZYJĘTE dla ea0924fb, NIE PRZYJĘTE dla cc0bb433 (wjazd mijał graczkę o 2,9 m), PRZYJĘTE dla poprawki 99e29577.
  - Rynek, 5 ziaren: 2 wozy, 4 ludzi, załoga widzi graczkę po 21–22 s.
  - Deptak i (560, −20), ziarna 1, 3, 4, 7: wóz najbliżej 45,1 m.
  - Zapis w czasie jazdy i marszu daje ten sam stan; stare zapisy działają.
- `pnpm dowod` w każdej rundzie: pada bez zmiany, przechodzi z nią. Mutacje zgodne.
- `pnpm gates` 7/7 po scaleniu main.

## Czego nie sprawdzono

- Gry w przeglądarce. E2e i pełne testy pakietów zostają dla CI.
- Do rejestru: przy (560, −20) załoga nie widzi graczki przez 45 s, prawdopodobnie przez ścianę. Wjazd na zwykłe pasy (`comingIn`) nie ma progu 45 m.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
