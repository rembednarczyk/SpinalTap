Naprawia: G-2164, G-2167, G-2150

Radiowóz na wezwaniu wychodził z ostrych zakrętów do 3,8 m obok swojej linii i uderzał w słupy, płotki i zaparkowane auta. Przyczyna jest wspólna dla wszystkich tych miejsc.

## Przyczyna
- Kierowca radiowozu liczył na większy skręt, niż ma auto: przy 4 m/s 0,57 pełnego, a fizyka daje 0,35.
- Nie uwzględniał uślizgu na zewnątrz łuku.
- Przyspieszał, gdy droga przed nim była już prosta, choć auto jeszcze skręcało.
- Na jednokierunkowej ścinał zakręt także tam, gdzie jezdnia ma jeden pas i obok nie ma miejsca (Hipoteczna, Peowiaków).

## Zmiana
Tylko na wezwaniu i na swoim pasie: skręt liczony jak w fizyce auta, poprawka na uślizg z krzywizny drogi, tempo łuku także pod autem, trzymanie linii na jednokierunkowej bez miejsca obok. Pościg steruje jak dotąd.

## Przed i po, po 8 ziaren na punkt
| Miejsce | Uderzenia przed | Po | Mediana dojazdu |
|---|---|---|---|
| Hipoteczna S 125, 140, 160 | 28 w ściany i słupy do 39,4 kJ, 17 w zaparkowane do 5,2 kJ | 0 | 31,2 → 29,4; 32,5 → 30,8; 34,9 → 34,2 s |
| Peowiaków S 60, 150 | 16 do 14,3 kJ | 0 | 27,4 → 24,6; 34,8 → 31,9 s |
| Biernackiego, powrót (S 480, 500) | 20 do 19,2 kJ | 4 otarcia po 0,6 kJ | bez zmian (do 0,6 s) |
| Plac Zamkowy | 4 do 18,9 kJ | 0 w ściany, 1 otarcie o auto z ruchu 0,2 kJ | 29,0 → 36,7 s |

| Zwykła ulica | Mediana przed | Po |
|---|---|---|
| Biernackiego | 27,5 s | 26,4 s |
| Narutowicza | 41,0 s | 40,3 s |
| Turystyczna | 22,0 s | 22,2 s |
| Grafa | 10,7 s | 10,8 s |
| 3 Maja | 27,6 s | 27,1 s |
| razem (40 przejazdów) | 27,0 s | 26,7 s |

Razem na tych pięciu ulicach: dojazdy 39 z 40 przed i po, postoje ponad 60 s 1 i 1, uderzenia w ściany 1 (10 kJ) i 0, w auta 0 i 0, poza jezdnią 2 s i 0 s.

## Do wiadomości
- **Plac Zamkowy jest wolniejszy** o 7,7 s w medianie, a czas poza jezdnią rośnie ze 136 do 181 s w sumie ośmiu przejazdów. Uderzeń w ściany już tam nie ma.
- Drugie wezwanie na Grafa (4 przejazdy): mediana 38,1 → 40,3 s, czyli więcej niż 3 %. Suma z trzech ulic drugich wezwań stoi: 500 i 501 s.

Część G-2163: Niecała zostaje otwarta. Drzewo przy (63,5; 313,5) stoi pniem 0,94 m od osi pasa, a radiowóz ma 1,12 m od osi do boku, więc zahacza o nie nawet na swojej linii: 8 uderzeń do 13,9 kJ przed, 8 do 11,8 kJ po. To wymaga poprawki mapy (kurator).

## Testy
- `police-corner-streets`: pięć miejsc, każde pada bez poprawki. `police-turn`: skręt, uślizg, tempo łuku i miejsce obok pasa, z progami z obu stron.
- Mutacje `docs/mutacje/radiowoz-zakrety.json`: 30 z 30.
- Zmieniony starszy test: `police-corner` sprawdzał ścinanie zakrętu na każdej jednokierunkowej, teraz tylko tam, gdzie obok pasa jest miejsce.
- Złoty hash determinizmu stoi. Ręcznie zmienione ślady: 10 z 16 w `police-unit-golden` i syrena w `traffic-golden`, wszystkie z jednostką na wezwaniu. Ślady ruchu bez jednostki, blokady i PIT stoją.
- `pnpm gates`: zielone, 7 z 7. Wszystkie `police*`, `traffic*` i `determinism*`: 887 z 892 na obciążonej maszynie, pięć przekroczyło limit 20 s; te cztery pliki puszczone osobno przechodzą (53 z 53).

Nie sprawdzono: gry w przeglądarce ani na telefonie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
