# Patronka kliniki „Bronka od szwów” (ADR-0143 P4)
`bash zrob.sh` odtwarza obraz muralu i linie jego światła (Blender 4.0.2, Python z numpy, scipy i Pillow; ok. 2 min).

1. `glowa_b.py`: głowa z rzeźby generatora postaci (`../characters`, karta Moriego jako start) przerobiona na kobietę ok. 50 lat: węższa żuchwa, usta z kącikami w dół, zmarszczka między brwiami, wyraźna powieka.
2. `poza1.py mural` (z `postac.py`, `buduj.py`): ciało i koszula, włosy, fartuch, soczewka, proteza; wskazujący i kciuk trzymają igłę.
3. `mural.py` (`bl.py`): Blender rzutuje postać na płaszczyznę muru (barwa, światło, głębia, normalne, numery części).
4. `maluj.py`: farba: dwa tony, kontur, granatowe tło, brzeg starej farby, pęknięcie tynku. Kropki rastra tylko na fartuchu i tle.
5. `linie.py`, `wydaj.py`: kontury światła z masek, poświata pod nimi, wycięte okna; pliki `packages/app/public/textures/mural-bronka.png` (1024 px), `mural-bronka-low.png` (512 px na telefon, światło w obrazie) i `mural-lines.generated.ts`. Układ igły i nici w obrazie na telefon powtarza `facade2077/mural.ts`: zmiana w jednym miejscu wymaga drugiej.

`cialo.npz` to wycinek ciała i koszuli (powyżej bioder) z generatora postaci tego repozytorium; całość to praca własna, bez cudzych materiałów.
