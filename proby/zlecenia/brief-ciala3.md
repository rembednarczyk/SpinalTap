# Ciała po śmierci, domknięcie (29.12)
Worktree `ciala`, gałąź fix/ciala-po-smierci (HEAD c0aa163cb). Dwie rundy pracy i dwie kontrole za nami; zlecenie pierwotne: S/brief-ciala.md, ostatni werdykt z miejscami i sondami: S/ciala-kontrola2.json, sondy w S/v2-ciala (v2-h.test.ts dłonie, v2-m.test.ts nogi).
G-2155, G-481, G-1301, G-1152 są przyjęte, G-1169 przyjęty jako częściowy: nie ruszaj ich zachowania.

## Do zrobienia
1. Oba błędy blokujące pochodzą z trzymania stopy w miejscu (`plantDying`, `planFoot`, G-1153): dłoń w udzie ok. 0,65 s po strzale z przodu na stojąco (do 36 mm, na bazie 0) i noga przechodząca przez nogę ok. 1,3 s po strzale z tyłu w chodzie (na bazie odstęp min. 11 cm).
   - JEDNA próba ograniczenia: stopa trzymana tylko dopóki nie szkodzi (np. łagodnie puszczona, zanim biodra opadną, albo gdy odstęp osi nóg lub uda od dłoni spada pod próg). Wzorzec: foot locking ze zwalnianiem (Kovar 2002). Mierz sondami kontroli: wszystkie postacie z obu list, 30/60/120 kl./s, stanie, chód 1,4 i 2,4, bieg, strzał z przodu, z tyłu i w głowę, cały upadek do leżenia.
   - Jeżeli po tej próbie zostaje choć jeden przypadek gorszy niż na bazie, wyjmij G-1153 z paczki: usuń trzymanie stopy i jego testy, zostaw resztę, G-1153 wraca do rejestru z ustaleniami. To dobry wynik, nie porażka.
2. Testy dłoni i nóg patrzą na cały upadek (dziś najwyżej 0,3 s), z progiem wobec bazy.
3. Testy na cztery luki z mutacji kontroli: `this.looks = 1` w `CharacterDeaths.lay`; długość nogi w `legOf` (jeśli zostaje); łagodny powrót łokcia w `clearFallingArms`; lot broni w pętli `left`, gdy ciało znika przed jej lądowaniem.
4. Teksty: poprawki opisu PR i changelogu z werdyktu wprowadź dosłownie; opis skróć do ok. 1500 znaków (S/pr-ciala.md, linia „Naprawia:” tylko z wpisami naprawionymi w całości, „Część G-1169” osobno).
5. Scal origin/main, raz `pnpm gates`, mutacje tylko zmienionych miejsc.
