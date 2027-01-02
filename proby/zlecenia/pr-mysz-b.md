Gracz nie zobaczy różnicy: zmiana jest tylko w testach `e2e`.

**Dlaczego.** Przy G-2215 okazało się, że Chromium bez ekranu po prośbie gry o mysz wpada w pętlę własnych ruchów myszy (23 z 24 startów) i zajmuje ponad jeden z czterech rdzeni, na których rysuje SwiftShader. Poprawka #2283 objęła jeden plik.

**Zmiana.** Blokada jest teraz we wspólnych `newGame` i `startNewGame`, więc działa we wszystkich testach z nową grą. Trzy testy, które naprawdę celują i klikają myszą (`smoke-play`, `own-car-lamps`, `hitch-report`), wołają `takesMouse` i dostają mysz jak dotąd.

**Pomiar (pięć grup e2e, suma sekund).** Po zmianie: 521, 823, 802, 801 i 727, razem 3674. Wcześniejsze przebiegi: 3955 (#2283), 4015 (#2280), 4175 (#2277), 4284 (#2278). Jest krócej o 7-14 %, ale to jeden przebieg, a maszyny GitHuba różnią się między sobą bardziej, więc zysk jest tylko prawdopodobny. Najdłuższa grupa: 823 s wobec 962-1100 s.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
