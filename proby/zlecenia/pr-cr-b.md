Naprawia: G-2387, G-2388

Dla gracza: włosy postaci bez czarnych strzępów, kropek i białych pasów na brzegach, w słońcu i nocą przy neonach; grzywka Hany bez czarnych zębów; przechodnie z brył mają gładką granicę światła, a ich włosy nie mają już białego pasa z boku (krótki biały brzeg na czubku głowy zostaje, jak dotąd). Lalka w ekwipunku liczy plik postaci po kawałku na klatkę i nie pokazuje pół postaci.

Jak: linia ekranu na postaci pomija szczeliny do 4 px i końcówki do 2 px (od 4 do 5 m wraca zwykła reguła), światło krawędzi włosów ma ich własną barwę i zanika na 3 cm, obrys skóry leży 3 cm z tyłu.

Dowód:
- obraz: kadry przed i po obejrzane (słońce, noc przy neonach, low, tłum);
- mutacje (`docs/mutacje/adr0142-resztki.json`): 105, 99 pada, 2 limit czasu testu, 4 bez skutku dla gracza; runda 2, 11: 10 pada, 1 limit czasu (menu bez liczenia pliku, test czeka na lalkę);
- lalka na low: test pilnuje, że plik liczy się, choć menu nie rysuje;
- typy, lint, testy zmiany zielone;
- zmienione migawki e2e: rynek-marsz.png i rynek-twarz.png (poprawione linie postaci);
- koszt: para przed/po na jednej maszynie (SwiftShader): wywołania bez zmian (high 554, low 386 w tej scenie), klatka high +1,3% i +0,6%, low +1,3% i -5,7%. Rozrzut większy niż próg 1%.

Nie sprawdzono: kosztu pod look=full,elewacje (pomiar nie dał wyniku), wywołań na Rynku z tłumem (limit 364), prawdziwego GPU, filmu w ruchu po ostatnich poprawkach, zdjęcia lalki (pilnuje jej test).

Zostaje: poświata miasta prześwituje przez głowę Moriego z profilu pod look=full (G-2396). Końcówka włosów 1-2 px traci linię ekranu na tle nieba, obrys z siatki zostaje (G-2398).


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
