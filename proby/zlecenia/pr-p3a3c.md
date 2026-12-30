Zamyka G-2222, część G-2268. ADR-0143, P3a-3 porcja c. Zgoda użytkownika 30.12: „Same okna w drzwiach muszą mieć głębię spasowaną z sąsiednimi oknami, wykonaj znalezione poprawki i wtedy możemy scalać”.

**Zmiana**, tylko za `?look=elewacje`
- Klinika: portal z kolumnami, łukowymi belkami i tarczą z koziołkiem, sieć na dachu, bledsza nić pól sieci. Cokoły kolumn są przeszkodą, przejście przez drzwi bez zmian.
- Szyby w drzwiach pokazują ten sam pokój co witryny obok, w tym samym świetle, z przodu i pod kątem.
- Sąsiednie fronty: zworniki, konsole, woluty, naczółki, ząbki gzymsu, prostsze kartusze.

**Limit siatki** („zwiększyć limit siatki, aby przeszły”, 29.12): 22 348 trójkątów i 41 961 wierzchołków na 14 frontów, telefon 3186, największy dom 2872 (`S/p3a3c-siatka.txt`). Do 2 % światła liczą się tylko nici koronki między poręczami i jej górna linia.

**Obraz:** `S/pm/p3a3c/ark-koniec.png` (wzór, main, teraz). Bez `elewacje` ściana kliniki różni się od main o 0,01 i 0,59 % pikseli w dwóch kadrach, dwa biegi samego main o 0,08 i 0,76 % (`S/p3a3c-zdj1`, `S/p3a3c-szum`). Marsz co 5 cm: ulica jak w main (2,0 % pikseli zmienia się wobec 2,1 %), koronka na dachu 8,4 % wobec 7,7 %.

**Koszt** (bez karty graficznej, mediana z trzech, `zdobienia` i `prog`; `S/p3a3c-koszt`): @@KOSZT@@

**Dowód:** `clinic-portal-look`, `clinic-lace`, `clinic-pieces`, `clinic-door`, `facade2077*`; mutacje @@MUT@@. Bramki: @@BRAMKI@@.

**Zmienione testy (rundy 1-4):** `facade2077-crown*` (sieć na całym grzebieniu zamiast płyty na środku; szczelin co najmniej 30, było więcej niż 30), `facade2077-inserts` (panele ustąpiły miejsca ozdobom), `facade2077` (limit siatki, kolumny do 0,30 m tylko przy drzwiach kliniki, nowe pary stykających się części), `wall-coat`, `wall-net`, `wall-wear` (liczby po ocenie: dom ochrowy, pas z daleka, ciepła cegła), `facade2077-mural` (dom patronki ma własną nić), `koi-pond` (podaje miejsce witryny).

**Nie sprawdzono:** prawdziwa karta graficzna i telefon. Odłożone: prześwit, sterczyny i arkady koronki.
