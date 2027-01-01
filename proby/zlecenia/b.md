Bez parametru nic się nie zmienia. Pod `?shading=sheet` postacie mają płaskie płaty światła i cienia jak na arkuszu animatora:

- dwa twarde progi i osobny kolor cienia skóry, włosów, ubrań i oczu, kolor ubrania z katalogu;
- cień miasta osobno od cienia postaci, cień grzywki i żuchwy, kreska ust;
- dwa neony po dwóch stronach postaci, na twarzy z granicą po kości policzkowej;
- ciągły kontur z 1,3-3 m, oprawki okularów bez przerw;
- nowa Seki oddaje barwy swojego rysunku (`film` w manifeście).
- kolory nie szarzeją (uwaga użytkownika z 1.01): żywsza barwa włosów i ubrań, biel zostaje biała i ma jaśniejszy cień, skóra jest jaśniejsza i mniej żółta; testy na piksel w `sheet-light-pixel.test.ts` (bez górnej granicy nasycenia, jasności `exposure` i bieli 0,05: testy przed C4).

**Dowód:** testy `packages/engine/test/sheet-*.test.ts`. Mutacje `docs/mutacje/adr0142-cieniowanie.json` z `--auto-progi --auto-linie`: 141 ze 142 zgodne, przebieg sprzed zmiany kolorów; zostaje równoważna `crowd-puppet.ts:109` (c1dom/mut3/mutate.txt); przeniesiona `sheetOf` 10 z 10 (c1r2/mut2/mutate.txt). Liczby kolorów: 2 z 10 mutacji kontroli padają (v0142k/mut1/mutate.txt), reszta czeka na testy przed C4.
**Koszt włączenia `?shading=sheet` (ta sama wersja gry z parametrem i bez, procesor zamiast GPU, przed scaleniem #2265 i przed zmianą kolorów, która dokłada 89 działań na piksel postaci do 535, bez odczytów tekstur; pm/cieniowanie/k9ci i k10ci):** bez `look` klatka low +5 do +11%, high +3 do +7%; z `look=full,elewacje,postacie` high +5%, low +1 do +3% w trzech parach i +37% w czwartej. Gracz bez `?shading=sheet` nie płaci nic mierzalnego: wobec main high bez różnicy, low w granicach rozrzutu, tyle samo programów shaderów (v0142/zdj1/skrypty/koszt-*). Programy shaderów: o 5-11 więcej. Start: o 1-4 s dłużej, w parze z +37% o 12 s.

**Nie sprawdzono:** telefonu i GPU, burzy, mgły, świtu. Lalka Seki w ekwipunku ma pod `?shading=sheet` dzisiejsze cieniowanie (do C4). Zostają kreski konturu w szczelinach włosów Kaito, przerywana linia na szelkach Ume oraz włosy i kurtka Seki w cieniu miasta ciemniejsze niż na rysunku. Włączenie dla gracza to osobny krok (C4).


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
