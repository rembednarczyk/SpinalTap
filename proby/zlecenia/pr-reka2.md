Część G-2193 (zgody użytkownika 29.12): dłonie zabitego, który osuwa się jak ogłuszony, i zabitego w chwycie.

## Co widać w grze
- Zabity w chwycie, zabity nieprzytomny i zabity przy wstawaniu po ogłuszeniu kładzie dłonie na ziemi, a nie w niej: w upadku i w leżeniu.
- Zabity w leżeniu nie opuszcza już uniesionej dłoni.
- Chwyt, cios przed upadkiem i pozostałe śmierci bez zmian.

## Dowód (39 postaci, `S/reka2/tabela.txt`)
- Najgłębsza dłoń przed i po: zabicie w chwycie 33,1 i 1,0 cm, osunięcie 8,8 i 0,4.
- Dłoń idzie do 3,6 cm na klatkę ponad dawny ruch (cel 6). W ubraniu do 0,3 cm głębiej (przedramię Genzo).
- Bajt w bajt jak na main (10 postaci, `rsdiff.py rs`): śmierć od przodu, z tyłu, w głowę, w marszu i po powaleniu, ogłuszenie, wstawanie, chód, bieg.
- Dłoń zostaje na miejscu, gdy ciało znika z chunkiem albo wczytaniem i wraca, oraz na wyższym gruncie (testy `dead-hands`). Po ponownym otwarciu strony gra nie pamięta pozy zwłok i kładzie je klipem śmierci, jak przedtem.
- Mutacje 13/13 i 22/22 (`S/reka2/mut2`, `mut3`). `pnpm dowod` potwierdza. Bramki zielone, hashe bez zmian (`S/reka2/gates`).
- Film przed i po: `S/reka2/film-uz.mp4`.

## Znane braki
- Zabity na stojąco, podniesiony i odłożony, ma dłonie do 8,5 cm w ziemi, jak przedtem (poza zgodą). Tak samo każde ciało, które zniknęło z chunkiem albo wczytaniem i wróciło, a potem zostało przeniesione (G-2257).
- Ogłuszony na początku wstawania po powaleniu ma prawą dłoń do 2,4 cm w ubraniu przez 0,3 s (Kurosawa, archiwista); łokieć na zewnątrz tego nie usuwa.
- Nowego Moriego nie ma jeszcze w grze, więc nie sprawdzony. Nie sprawdzono też telefonu.
