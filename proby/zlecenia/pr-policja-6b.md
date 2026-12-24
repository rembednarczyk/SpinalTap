## Co
ADR-0116 etap 6b: pościg radiowozami według poziomu.

- Przy heat Tessen radiowozy jadą na syrenie do `lastKnown`, 1, 2 albo 3 według poziomu (`CHASE_UNITS`). Radiowóz trzyma miejsce, a gdy graczkę widziano dalej niż 60 m (`CHASE_NEAR`), rusza za nią. Załoga wysiada tylko przy pieszej graczce.
- Decyzja użytkownika 13.12: strzał przy radiowozie nie stawia nowych pieszych. Załoga wysiada i wzywa wsparcie. Każde wsparcie przyjeżdża pojazdem, a pobliski patrol pieszy dołącza do akcji. Gdy `lastKnown` leży dalej niż 80 m, wezwanie idzie do punktu 80 m od graczki (`callPlace`). Auto staje tam przy pasie, a załoga idzie pieszo.
- Radiowozy parkują w rzędzie w kolejności przyjazdu (`lineUp`). Miejsce w rzędzie odsuwa się od pasa w poprzek i od zakrętu (`rowSpot`, `world/police-row.ts`).
- `pullUp` kończy drogę 8 m przed graczką, a kierowca hamuje do 9 m/s².
- `systems/police-sight.ts`: radiowóz w pościgu widzi graczkę.
- Poprawka uwagi v1737: trafienie radiowozu z załogą zgłasza `assault` tylko przy pościgu Tessen.
- ADR-0116: orkiestrator akceptuje złote hashe w całym zadaniu, decyzja użytkownika 13.12, wpis w `docs/decyzje.md`.

## Sprawdzone
- Weryfikacja v1742d PRZYJĘTE, na innych skrzyżowaniach niż autor: Turystyczna, Staszica, Plac Zamkowy, heat 2 i 3.
  - Auta z rzędu stoją co najmniej 3,9 m od pasa w poprzek. Na bazie stały 1,7–2,7 m.
  - Za zasięgiem wezwania przyjeżdżają 2 auta. Pieszych spoza załóg jest 0.
  - Zapis w trakcie wezwania daje ten sam stan co gra ciągła.
- Mutacje 7/7, testy police, reinforcement, tessen-hunt, street-crime i determinism 201/201, najdłuższy 3,3 s.
- `pnpm gates` 7/7. Złoty hash bez zmian.

## Niesprawdzone
- e2e lokalnie, bo renderer się nie zmienił.
- Znane, trafią do rejestru:
  - pierwsze auto wezwania nadal może stanąć przy skrzyżowaniu;
  - `pullUp` przy graczce bliżej niż droga hamowania;
  - Grafa s 12 i s 30 przy heat 3 zostaje bez radiowozu przez 40 s.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
