Nocą szyld barwi krawędź sylwetki Seki, mieszkańców, wrogów i policji. **Domyślnie wyłączone i poza `?look=full`**: działa dopiero pod `?look=full,postacie` (albo `?look=neony,postacie`). O włączeniu decyduje użytkownik po arkuszu. To porcja c z P1d-2 (ADR-0143, wiersz P1d-2c).

## Co widać z przełącznikiem
- **Krawędź** ma barwę najmocniejszego szyldu obok: różową pod NEON KOI, turkusową pod KLINIKĄ, bursztynową pod RAMEN. Zastępuje krawędź w barwie dzielnicy z mroku, więc postać ma jedną.
- **Twarz, skóra i jasna tkanina** zostają swoje: biorą 30% krawędzi, a na płaszczyznach nic. Czerwona kokarda nie bierze nic.
- **Ciemna tkanina** od strony szyldu ma słaby odcień.
- **Mieszkańcy z tłumu** mają 25% siły, bo pełna robiła z ich głów kolorowe pierścienie.
- **Nie ma go** w dzień, pod dachem domu i przy zgaszonym szyldzie. Między szyldami barwa przechodzi w 0,35 s, po teleporcie od razu.
- **Nieruchomi ludzie z siatki mebli go nie dostają.** Leżą w jednej siatce z meblami i nie mają własnego środka ani krawędzi, którą światło mogłoby zastąpić.

## Jak to działa
- `npr/figure-neon.ts`: kierunek, barwa i siła czytane raz na klatkę na postać, na procesorze, z istniejącej siatki `neon-field`. Barwę daje suma po źródłach (`NeonField.signAt`), pytana co 0,25 m albo 0,5 s, bo jest najdroższa.
- **Uniformy:** 3 na postać (9 liczb). Tłum jest jedną siatką, więc jego program dostaje 2 tablice po 16 wektorów z najbliższymi oświetlonymi mieszkańcami. Bez nowych tekstur i przebiegów.

## Koszt
**Procesor**, zbudowana gra przy klinice i na deptaku, ta maszyna:

| | W marszu | Stojąc |
| --- | --- | --- |
| Zwykły tłum (34–37 postaci pytanych w klatce) | 0,13–0,19 ms na klatkę | 0,09–0,14 ms |
| 12 osób | 0,05–0,06 ms (w biegu 5 m/s 0,09–0,15) | ok. 0,03 ms |

W marszu to ok. 0,004–0,005 ms na postać. Oddanie światła siatce kosztuje 0,1 µs, a w tych klatkach było ich 17–48.

**Klatka** na maszynach GitHuba bez karty graficznej, ten sam kod z `?look=full` i z `?look=full,postacie`, zwykły tłum, mediana z dwóch przebiegów na wersję:

| Jakość | Seki z 2 m | Kamera gracza |
| --- | --- | --- |
| `high` | −0,9% | +1,0% |
| `medium` | +0,2% | +2,2% |
| `low` | +1,6% | −3,3% |

To szum: ta sama wersja różniła się między przebiegami o 1–7%. Wywołania, trójkąty i pamięć obrazów są takie same. **Telefonu i prawdziwej karty graficznej nie mierzono.** Na telefonie do sprawdzenia jest pętla po 16 światłach w każdym wierzchołku tłumu; gdy nie wyrobi, ujmuje się ją pierwszą.

## Testy
- **Bez `postacie`** tekst shadera postaci i miasta jest ten sam co na main: sprawdzone jednorazowo na 338 zestawach opcji. Na stałe testy pilnują, że gra gracza i `?look=full` nie mają ani kodu, ani uniformów, ani odczytu tego światła.
- **Obraz bez `postacie`**, main i gałąź, 6 kadrów z Seki (gra gracza, `?look=full`, `low`): najwyżej 0,09% pikseli różni się o więcej niż 8 z 255. Trzy z tych kadrów zrobione dwa razy na samym main różnią się o 0,01–0,15%, więc to ruchome szyldy i odblaski. W czterech kadrach na Seki nie ma żadnej różnicy. W piątym różni się 6 pikseli na krawędzi uda, ale to zdjęcie z main było wyjątkiem: 8 powtórek na main jest w tym miejscu takich samych jak gałąź. W szóstym (`?look=full`, kamera gracza) Seki przecinają ruchome kręgi światła, więc tam porównania nie ma.
- **Obraz z `postacie`** jest przyjęty na a24ab89a0. Od tamtej pory `packages/engine/src` się nie zmienił.
- **Progi** z obu stron: `figure-neon.test.ts` (odczyt, barwa, wygładzanie), `figure-neon-pixel.test.ts` (krawędź i odcień policzone na procesorze), `figure-neon-wiring.test.ts` (które programy i kto podaje światło).
- **Mutacje** (`docs/mutacje/adr0143-p1d2c.json`): 154 z 154 zgodne, w tym 153 mają paść i padają, a jedna jest równoważna (wcześniejsze wyjście z funkcji przy braku światła). W pierwszym przebiegu jedna przeszła: dom liczony jako prostokąt; ma teraz test z domem w kształcie L. Stałych do `--auto-progi` zmiana nie ma.
- **`pnpm dowod`:** testy padają z plikami z main i przechodzą ze zmianą.
- **`pnpm gates`:** 0 z 7 padło. Złote hashe, budżety, schemat zapisu i migawki NPR bez zmian.
- **Zmienione istniejące testy:** `boot-params`, `city-look-wiring` i `paint-pass` mają w spisie części wyglądu nową pozycję `figures`. Żaden próg się nie zmienił.

## Nie sprawdzono
- Telefonu i prawdziwej karty graficznej.
- Kontrastu sylwetek z 5, 15 i 30 m liczbowo oraz obrysu wroga i skanera z włączonym światłem: przy domykaniu nie były mierzone. Shader liczy krawędź jako 1,12 raza jaśniejszą od tkaniny pod nią, najwyżej do bieli.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
