# Tańsza kreska i cień kontaktowy, ten sam obraz (ADR-0079, odchudzanie karty)
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Worktree /home/user/SpinalTap/.claude/worktrees/tusz, gałąź perf/tanszy-tusz od origin/main 5c71d5a51, pakiety zainstalowane. Bez pusha.

## Po co
Na telefonie użytkownika klatkę trzyma karta. Przebiegi kreski z cieniem kontaktowym kosztują tam 4,5 ms na Rynku i 5,1 ms na Krakowskim (`?koszt=karta`, 1833×789 i 1833×616, jakość `high`), z czego samo drugie rysowanie miasta do bufora geometrii 3,4 ms na Krakowskim i zero na Rynku. Pomiary: docs/adr/0079-urzadzenie-docelowe-i-apk.md „Piąty pomiar” i „Szósty pomiar”; historia prób: docs/plany/odchudzanie-miasta.md (przeczytaj „Karta: co rysuje klatka” i „Etap 5”, żeby nie powtarzać odrzuconych dróg: bufor z próbek obrazu, normalne z głębokości, meble w buforze do 75 m).

## Co zrobić
1. Rozłóż koszt: przebiegi od kreski (`npr/line-art.ts`), cienia kontaktowego (`npr/contact-shade.ts`, `contact-shade-pass.ts`), bufora (`npr/gbuffer-formats.ts`) i kolejność w `npr/scene-passes.ts`. Policz na każdy przebieg: rozmiar celu, format, odczyty tekstur na piksel (najczęstsza i najgorsza droga), odczyty zależne od wyniku innego odczytu, liczbę przełączeń celu i skopiowań. Tabela do opisu PR.
2. Znajdź oszczędności, przy których obraz jest ten sam: wczesne wyjście (niebo, odległość ponad zasięg kreski), wspólny odczyt dla kreski i cienia, złączenie przebiegów, węższy format, wynik liczony raz na klatkę zamiast na piksel, mniej przełączeń celu na karcie kafelkowej (telefon), `invalidateFramebuffer` dla głębokości, której nikt już nie czyta. Weź te o najlepszym stosunku zysku do kodu; nie musisz brać wszystkich.
3. „Ten sam obraz” znaczy: różnica pikseli nie większa niż między dwoma zdjęciami tej samej zamrożonej klatki bez zmiany (próg 0,2 jak w e2e/npr-perf.spec.ts). Miejsca: Rynek, Krakowskie, dach, klinika z postacią blisko; 13:00 i 22:00; jakości `high`, `medium`, `low`; dziś oraz `?look=full` i `?look=full,farba`. Wejście na 1280×720 i na proporcję telefonu 1833×789. Gdy oszczędność zmienia choć trochę obraz, nie wchodzi: opisz ją z liczbą pikseli i zostaw jako propozycję.
4. Koszt przed i po: prawdziwej karty tu nie ma. Podaj liczby odczytów i przełączeń oraz stosunek czasu przebiegów w SwiftShader (pary na przemian, mediana, dwa przebiegi) i napisz wprost, że na telefonie to domysł. `?koszt=karta` ma po zmianie dalej mówić prawdę (okno „bez kreski i cienia”, okno samego bufora).
5. Mniejsze drugie rysowanie miasta (K1) tylko jako notatka do 15 wierszy: która droga jeszcze została po odrzuconych próbach, ile kodu i jakie ryzyko dla obrazu. Bez wdrażania.

Jeżeli po rozłożeniu kosztu okaże się, że bez zmiany obrazu nie ma oszczędności większej niż ok. 10% odczytów kreski i cienia, nie buduj niczego na siłę: oddaj tabelę i wniosek. To też jest dobry wynik.

## Granice
- Jakości, zasięgi, grubość i kolory kreski bez zmian. Bez parametru i z `?look=` ten sam obraz.
- Limit 500 linii na plik, code-health, `tools/perf-budgets.json` bez podnoszenia. Liczba wywołań nie rośnie.
- Testy: miejsca, w których skrót mógłby zmienić piksel (granica zasięgu, niebo obok sylwetki, znak postaci i zabytku w alfie, farba), z obu stron progu. Mutacje według S/mutacje-ci.md, plik docs/mutacje/adr0079-tusz.json.
- Na końcu raz pnpm gates. Opis PR w S/pr-tusz.md (bez nagłówka z tytułem; tabela kosztu, co wzięte, co odrzucone i dlaczego, czego nie sprawdzono), changelog.d jednym zdaniem, jeżeli coś wchodzi. ADR-0079 i planów w docs/plany nie edytuj: zdania do nich podaj w raporcie.

## Kolizje i maszyna
- Równolegle: mgla (screen-fx.ts, toon-*.ts, npr/neon-*.ts, steam-vents.ts), klatki (gpu-pacer.ts, city-cost*.ts, PR #2113 w CI), rece (postacie), plaszcz (narzędzia ubrań). W screen-fx.ts zmieniaj najwyżej pojedyncze linie.
- Maszyna jest zajęta: ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku, zdjęcia przez GitHuba (S/zdjecia-ci.md), jedna przeglądarka naraz.
