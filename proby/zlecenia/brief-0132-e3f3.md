# ADR-0132 E3f, część 3: fartuch Moriego na łańcuszkach we wszystkich ruchach
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
Zasady: S/brief-rules.md. Podstawa: S/brief-0132-e3f.md (sekcja „Wybór użytkownika z filmu”), ADR-0132 wiersz E3f. Baza: origin/main po scaleniu części 2. Worktree /home/user/SpinalTap/.claude/worktrees/gen-fartuch, gałąź feat/adr0132-e3f-fartuch. Opis PR: S/pr-0132-e3f-3.md.

## Decyzja użytkownika (25.12)
Łańcuszki z rzędem punktów (wersja C) we wszystkich ruchach, także w siadzie i kucaniu. Wersji mieszanej ani wracania do stałej płachty w kucaniu nie wolno wprowadzić bez jego zgody.

## Zadania
Paczka glitchy G-2105, G-2106 i G-2107 (decyzja użytkownika 25.12: „Poprawę możemy wrzucić jako glitch”): do każdego osobny commit i test, który pada przed poprawką. W opisie PR linia „Naprawia: G-2105, G-2106, G-2107”.
1. **Kucanie (G-2105):** płachta zsuwa się dziś z uda w wąski, poszarpany pas i zostaje tak przez cały klęk (S/0132-e3f/film.mp4, klatki S/0132-e3f/podglad-filmu/ab.png). Ma leżeć na udzie jak we wzorze z Blendera: szeroka, jednym kawałkiem, bez dziury przy pasie i bez ostrego szpica. Sprawdź w tej kolejności: tarcie o udo z karty materiału, trzymanie szerokości między łańcuszkami, kształt kolizji uda i kolana, cel spoczynku w zgiętym biodrze. Nie zaczynaj od nowych kości.
2. **Siad:** płachta równo na obu udach; odchylenie od wzoru nie większe niż stałej płachty (26,4 cm) albo wyjaśnienie z obrazem, skąd różnica.
3. **Rąbek (G-2106):** dziś ząbkowany w obu wersjach, w biegu ostry szpic (klatki 46-50). Ma być gładką linią w każdym ruchu. Podaj największy kąt złamania rąbka przed i po (przed: 34-39°) i dobierz próg z obu stron na podstawie wzoru z Blendera.
4. **Porządek:** usuń wersję B z narzędzia, filmu i testów. Domyślny plik fartucha Moriego dostaje C; Mori wchodzi do gry dopiero w E7, więc gra się nie zmienia.
5. **Kości na wierzchołek:** fartuch ma 8 wpływów. Policz, ile wierzchołków tego potrzebuje, i sprowadź do 4, jeśli różnica położenia jest poniżej 2 mm.

## Nie psuć
Pole spodni przed płachtą, spoczynek bez drgań, 30 i 60 klatek, teleport, wczytanie, pauza, zwolniony czas, przejście na stałą wersję daleko i na `low`, dziecko i Seki bez nowych kości: liczby z części 2 nie gorsze. Warunku ADR nie luzuj sam; jeśli nie da się go spełnić, oddaj pomiar i kadr.

## Film dla użytkownika
S/0132-e3f3/film.mp4 (do 60 s, do 15 MB) i film-ark.png: dziś (stała), część 2, po zmianie; te same klatki i kamera; każda postać pod tym samym kątem (osobne ujęcia zamiast jednego szerokiego kadru); stanie, chód, bieg, zwrot, siad, kucanie z przodu i z boku; wejście w kucanie i wstanie w zwykłym tempie. Skrzynka w siadzie pod postacią, a nie za nią.

## Kolizje i poza zakresem
Paczka rąk zmienia `arm-room.ts` i `arm-clear.ts`, nie tkaninę. Poza zakresem: płaszcz (osobny PR zaraz po tym, na tym samym mechanizmie), ruch ciała (E3d), wejście Moriego do gry.

## Przejęte z drugiej kontroli części 2
- **Spodnie przed płachtą (G-2107, osobny commit i test):** w zwrocie w miejscu druga postać pokazuje do 0,27 cm² w dwóch klatkach z 60, trzecia 0,09 w jednej, stała płachta 0. Zejdź do 0 w każdej klatce, także u postaci 4 i 5; warunek ADR bez zmian (użytkownik 25.12: „skrawek dopisz do paczki”).
- **Skala postaci:** mutacja „grawitacja bez skali” przechodzi (dziecko 0,7); parametr `scale` w `sheet-figure.ts` nie jest użyty. Dopisz test.
- **Luz 24 mm** (wcześniej 18) oddalił płachtę od wzoru w kucaniu z 13,6 do 16,4 cm. Po naprawie kucania sprawdź, czy luz może wrócić do mniejszego.
- **Zwolniony czas ×0,1:** skok do 11,5 mm na klatkę w biegu, 23 mm zaraz po wejściu; tylko jeśli tanio.

## Stan po wymianie kontenera (26.12)
- Baza: origin/main (część 2 jest w main jako #2091, commit f2a243922). Film `S/0132-e3f/film.mp4`, jego klatki i pliki robocze części 2 przepadły. „Dziś” i „część 2” nagraj od nowa narzędziami z main, zanim zmienisz kod; to samo z liczbami odniesienia (rąbek, odchylenie od wzoru, przebicia).
- Mori: przebudowa w ok. 35 s: `head.py --out … --hair A`, potem `garmentbuild.py --card chars/mori/karta.json --ubrania koszula,spodnie,fartuch --baza glowa.vrm --plachta lancuszki-rzad`; gotowe pliki na gałęzi kopii `proby/generator-22-12`, katalog `proby/gen22/mori/` (tylko odczyt przez `git show`).
- `pnpm podglad:postac` zgłasza ok. 180 mm spodni w fartuchu nawet w staniu: prawdopodobnie mierzy otwartą płachtę jak bryłę. Nie opieraj na tej liczbie wyniku.
- Film trwa krótko: nagrywaj po jednej postaci i jednym ruchu, części po ok. minucie, sklej na końcu.
