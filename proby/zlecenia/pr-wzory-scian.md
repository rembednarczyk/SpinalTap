**Zmiana:** wzory farby i zużycia ścian są w trzech plikach (1,5 MB), a gra ich nie liczy na starcie (G-2282, zgoda użytkownika 30.12). Dotyczy tylko wyglądu z `elewacje` albo `farba`; telefon bierze mniejszy plik. Bajty tekstur są te same.

**Dlaczego nie PNG:** kanał alfa niesie wzór, a przeglądarka może przy odczycie zmienić barwy pod alfą.

**Bez pliku:** ściana ma średnią wzoru, bez rys i siatki. Start gry czeka na pliki w etapie shaderów, najwyżej 900 klatek; gdy plik przyjdzie później, wzór pojawia się już w grze. Po błędzie serwera gra pyta ponownie i na to już nie czeka.

**Sprawdzone:** test porównuje pliki z kodem co do bajta (odświeżenie: `WALL_FILES=write …/wall-files.test.ts`), wczytanie, 404, 503, plik ucięty, telefon i komputer; 281 testów w 18 plikach (wszystkie wall-*.test.ts, city-look-wiring i lista autorów); 29 automatycznych mutacji zmienionych linii, 24 wykryte, po reszcie dopisane trzy sprawdzenia. Zdjęcia przed i po na GitHubie (8 kadrów): ściany takie same, różnią się ruchome szyldy, lampiony, drony i słabe odbicia na jezdni (0,06-1,16% pikseli; w kadrze zwykłego wyglądu, który plików nie używa, 0,16%).

**Lista autorów** pilnuje od teraz także plików `.bin`; brakujący wpis miał plik próby tłumu.

**Pomiar startu** (GitHub bez karty graficznej, trzy pary na przemian): najdłuższe zadanie głównego wątku krótsze o ok. 1 s (`high` 12,1 → 11,2 s, `low` 12,2 → 11,2 s). Cały start trwa tyle samo (`high` 48 i 47 s, `low` 40 i 41 s; suma długich zadań na `low` w 18 parach biegów 23,8 i 23,1 s), więc w dzienniku zmian nie ma o tym wpisu.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
