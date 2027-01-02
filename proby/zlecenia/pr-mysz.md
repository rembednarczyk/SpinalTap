Gracz nie zobaczy różnicy: zmiana jest tylko w testach `e2e`.

**Dlaczego.** Przy G-2215 okazało się, że Chromium bez ekranu po prośbie gry o mysz wpada w pętlę własnych ruchów myszy (23 z 24 startów) i zajmuje ponad jeden z czterech rdzeni, na których rysuje SwiftShader. Poprawka #2283 objęła jeden plik.

**Zmiana.** Blokada jest teraz we wspólnych `newGame` i `startNewGame`, więc działa we wszystkich testach z nową grą. Trzy testy, które naprawdę celują i klikają myszą (`smoke-play`, `own-car-lamps`, `hitch-report`), wołają `takesMouse` i dostają mysz jak dotąd.

**Pomiar.** Czas pięciu grup e2e przed zmianą (#2283): 731, 889, 962, 649 i 724 s, razem 3955 s. Czas po zmianie dopiszę z CI tego PR-a.
