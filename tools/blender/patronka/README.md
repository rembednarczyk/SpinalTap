# Patronka kliniki „Bronka od szwów” (ADR-0143 P4)
`bash zrob.sh` odtwarza obraz muralu i linie jego światła (Blender 4.0.2, Python z numpy, scipy i Pillow; ok. 2 min).

1. `glowa_b.py`: głowa z rzeźby generatora postaci (`../characters`, karta Moriego jako start) przerobiona na kobietę ok. 50 lat: węższa żuchwa, usta z kącikami w dół, zmarszczka między brwiami, wyraźna powieka.
2. `poza1.py mural` (z `postac.py`, `buduj.py`): ciało i koszula, włosy, fartuch, soczewka, proteza; wskazujący i kciuk trzymają igłę.
3. `mural.py` (`bl.py`): Blender rzutuje postać na płaszczyznę muru (barwa, światło, głębia, normalne, numery części).
4. `maluj.py`: farba: dwa tony, kontur, granatowe tło, brzeg starej farby, pęknięcie tynku. Kropki rastra tylko na fartuchu i tle.
5. `linie.py`, `wydaj.py`: kontury światła z masek, poświata pod nimi, wycięte okna; ta sama lista linii idzie do gry i na telefon. Pliki `packages/app/public/textures/mural-bronka.png` (1024 px), `mural-bronka-low.png` (512 px na telefon, światło w obrazie) i `mural-lines.generated.ts`.
6. `odcisk.py`: skróty plików generatora i trzech plików gry w `raport.json`. `tools/blender/test/patronka-mural.test.ts` pada, gdy ktoś zmieni jedno bez drugiego; po zmianie generatora puść `zrob.sh` (samo `odcisk.py` tylko wtedy, gdy zmiana nie rusza obrazu, np. komentarz).

`cialo.npz` to wycinek ciała i koszuli (powyżej bioder) z generatora postaci tego repozytorium; całość to praca własna, bez cudzych materiałów.
