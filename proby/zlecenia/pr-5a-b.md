**Dla gracza:** w kucki Seki i strażnicy stawiają kroki nagrane dla każdego z ośmiu kierunków, a obracając się w miejscu o ponad 25 stopni, przestępują z nogi na nogę. Ruch przyjęty na filmie 02.01; potem doszły trzy uzgodnione poprawki. Naprawia: G-2361.

**Dowód**
- Krok w bok przy 1,75 m/s: poślizg na metr drogi w lewo 5,0 cm, w prawo 3,1 (przed poprawką 15,5 i 11,6).
- Obrót: tylny but do 6,4 cm nad ziemią, po ziemi 0,6 cm na 90 stopni (było 32), koniec do 0,05 s po zatrzymaniu.
- Zatrzymanie: zmiana prędkości kolana do 4,1 cm na klatkę w 48 próbach (było 12,3).
- Testy `crouch-{steps,turn,moves,parts}` przy 30 i 60 kl./s: osłona, przewrót, lądowanie, celowanie, pierwsza osoba, śmierć.
- Kto nie kuca, ma pozy co do joty z main (18 przebiegów: Seki, przechodnie, dziecko, policjant).
- Koszt (bez karty graficznej, obciążona maszyna): ok. 35 µs więcej na idącą w kucki postać, 20 µs w obrocie, klęk bez zmian.
- Mutacje kodu gry: 186 z 186 zgodnych; 19 bez skutku ma powód w `docs/mutacje/adr0145-5a.json`. Import z FBX i skrypty filmu nie mają testów.

**Do wiedzy:** w gęstszym przeglądzie 272 zatrzymań 9 przekracza 5 cm na klatkę: 7 do 5,3, a 2 (puszczenie gałki w kroku w lewo) do 8,5. Symulacji nie ruszano.

**Nie sprawdzono:** obrazu po tych trzech poprawkach (film jest sprzed nich), prawdziwego telefonu.
