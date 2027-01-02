# fix(engine): drobne wady nowego cieniowania postaci (ADR-0142, G-2387, G-2388)

Dla gracza: włosy postaci bez czarnych strzępów, kropek i białych pasów na brzegach, w słońcu i nocą przy neonach; grzywka Hany bez czarnych zębów; przechodnie z brył mają gładką granicę światła, a włosy bez białego rantu. Lalka w ekwipunku liczy plik postaci po kawałku na klatkę i nie pokazuje pół postaci.

Jak: linia ekranu na postaci pomija szczeliny do 4 px i końcówki do 2 px (od 4 do 5 m wraca zwykła reguła), światło krawędzi włosów ma ich własną barwę i zanika na 3 cm, obrys skóry leży 3 cm z tyłu.

Dowód:
- obraz: S/pm/cien-resztki/ark-koniec.png (dziś | przyjęty | po poprawkach; kolumny „dziś” mają inną pozę i tło);
- mutacje: S/cien-resztki-mut2/mutate.txt, 105 mutacji, 99 pada, 2 kończą się limitem czasu testu (menu bez liczenia pliku), 4 przechodzą i nic nie zmieniają dla gracza;
- typy i lint zielone: S/cien-resztki-gates;
- koszt: S/cien-resztki-koszt, para przed/po na jednej maszynie (SwiftShader): wywołania bez zmian (high 554, low 386 w tej scenie), klatka high +1,3% i +0,6%, low +1,3% i -5,7%. Rozrzut jest większy niż próg 1%.

Nie sprawdzono: kosztu pod look=full,elewacje (pomiar nie dał wyniku), wywołań na Rynku z tłumem (limit 364), prawdziwego GPU, filmu w ruchu po ostatnich poprawkach, zdjęcia lalki (pilnuje jej test).

Zostaje: poświata miasta prześwituje przez głowę Moriego z profilu pod look=full (osobne zgłoszenie).
