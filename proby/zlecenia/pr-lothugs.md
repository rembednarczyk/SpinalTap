## Co
Nowa kontrola skanu `lot-hugs-carriageway`: parking `surface` (tag `parking=surface` albo bez tagu), którego co najmniej 25% obwodu leży w 1,5 m od jezdni albo na niej, to zatoka postojowa otagowana jak plac. Jezdnia: oś ulicy z `streets` i jej zasięg `half` (ulica bez `half` nie ma jezdni). Jedno znalezisko na obrys, w środku ciężkości, klucz „chunk x,z” kwadratu 10 m.

## Dlaczego
Propozycja kuratora z przeglądu G-1667 (#1912): takie obrysy gra rysuje jako plac zamiast pasa postojowego przy jezdni, a dotychczasowy skan ich nie widział.

## Wynik
16 obrysów w 6 dzielnicach, przyjętych do bazy jako G-1772 (decyzja orkiestratora w trybie nocnym, precedens G-1667; docs/decyzje.md na gałęzi rejestru). Z bazy kuratora złapane w522499471 i w227698440; w1261814243 nie (21%: reszta boku przy deptaku Karmelickiej bez jezdni). Inne pliki bazy bez zmian.

## Dowód
`tools/glitch-scan/test/lot-hugs-carriageway.test.ts`: łapane pas wzdłuż krawężnika i parking na jezdni; niełapane parking 6,5 m od jezdni, podwórze z wjazdem (ok. 8% obwodu), `street_side`, strona bez zasięgu, ulica bez `half`. `pnpm mutate` 6/6 (próg udziału, odległość, strona ulicy, filtr rodzaju, powtórzone id, pusta kontrola). Bramki 7/7, złote hashe bez zmian, import i mapa bez zmian.

Zmiana tylko w narzędziach i bazie skanu, bez weryfikatora.
