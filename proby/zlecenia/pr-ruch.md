**Co widać:** barki, plecy, dłonie i stopy Seki idą jak w oryginalnych animacjach. Głębiej ugina kolana, więc głowa jest średnio o 11,5 cm niżej w biegu i 6 cm niżej w chodzie (`ruch/seki/obsada-seki.json`). Wstając, opiera się na płaskiej dłoni. `?ruch=dawny` pokazuje stary ruch.

**Bez zmian:** reszta ruchów Seki bit w bit (`full-motion.test.ts`), Kaito i Mei do 2 mm.

**Poprawione po kontroli:**
- kucnięcie w marszu 3,5 m/s: biodra do 5,5 cm na klatkę przy 60 kl./s zamiast skoku o 13-21 cm (dawny ruch 5,4; `ruch/r2-kuc2.json`);
- ręce nie wchodzą w kurtki i kamizelki: odstawienie liczone z prawdziwego barku i miednicy;
- płyta kamizelki kuloodpornej wisi na klatce, nie na obojczykach; w biegu klatka przebijała ją do 8,5 mm, teraz wcale;
- drugie ogłuszenie w trakcie wstawania nie przesuwa bioder (G-2237).

Progów nie zmieniono. Przeliczone są trzy zapisy pomiarów Seki, w których ręce stoją teraz inaczej: `ustawienie.json` (do 21 mm), `wiernosc.json` (do 2,1 stopnia), `upper-fit.test.ts`.

**Koszt** na Seki, mediana: bieg 152 na 328 µs, chód 240 na 467 µs (`ruch/r2-koszt.json`).

**Sprawdzone:** `pnpm gates` zielone (`ruch-gates-r3`), 5 plików czerwonych w CI przechodzi lokalnie bez zmiany progów, testy padają bez poprawek (`ruch/r2-dowod`). Mutacje zmienionych linii: 100 ze 109 (`ruch/r2-mut3`), potem jeszcze jedna zamknięta testem (`ruch/r2-mut4`); z pozostałych 8 siedem nie zmienia ruchu, a jedna (`full-lean.ts:154`) jest oceniona tylko z kodu.

Migawka `rynek-marsz` jest zrobiona od nowa po odsunięciu rąk od ubrania; od poprzedniej różni się obrysem ramion Seki.

**Nie sprawdzono:** telefon, pozostałe migawki (sprawdzi je CI). Zostaje: śmierć w podparciu obraca dłoń o ok. 91 stopni w jednej klatce, trafienie w połowie przewrotu szyję o 54-63.

Arkusz: `ruch/r2-ark.png`, film: `ruch/seki/film-koniec.mp4`.
