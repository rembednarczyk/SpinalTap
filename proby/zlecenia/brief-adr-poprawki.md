# Poprawki 38 otwartych ADR-ów po przeglądzie (polecenie użytkownika 31.12)
Użytkownik chce, żeby ADR-y z kolumn „Do zrobienia” i „W toku” zgadzały się z najnowszymi decyzjami i z kodem. Praca tylko w dokumentacji. Worktree /home/user/SpinalTap/.claude/worktrees/adr, gałąź docs/adr-aktualnosc (istnieje). S=/tmp/claude-0/s/999399459739/scratchpad.
Dane: S/adr-uwagi/<numer>.json (uwagi czytelnika, `sprawdzenie` niezależnej osoby, `przeoczone`).

## Zasady
1. Wprowadzasz uwagi ze sprawdzeniem „potwierdzone”. „Obalone” pomijasz. „Niepewne” zapisujesz najwyżej jako uwagę „do sprawdzenia przy budowie”, a gdy sprawdzający pisze, że nie ma podstaw, pomijasz.
2. **Nie zmieniasz decyzji użytkownika i nie dopisujesz nowych.** Gdzie decyzja już zapadła, cytujesz ją z datą i odsyłasz do docs/decyzje.md. Sprawy z listy pytań niżej zapisujesz jednym zdaniem „czeka na odpowiedź użytkownika (31.12)” z zaleceniem.
3. Zmieniasz zdania na miejscu, zamiast dopisywać długie sekcje. Nieaktualny tekst usuwasz albo zastępujesz krótkim odsyłaczem; historia jest w gicie. Żaden ADR nie rośnie o więcej niż 10 %, 0084, 0076 i 0125 mają zmaleć.
4. **Tabela etapów steruje tablicą** (tools/orkiestracja/refresh-board.py, `adr_stages`: ostatnia sekcja z „Etapy” w nagłówku, pierwsza tabela, wiersz zrobiony ma w komórce etapu albo zakresu słowo „zrobione”). Zrobiony etap: „(zrobione DD.MM, #N)”; zrobiony w części: zostaw wiersz i napisz w zakresie, co zostało, bez słowa „zrobione” (użyj „część gotowa: …”). Skreślony etap: usuń wiersz. Brakujące etapy: dopisz wiersz. ADR bez tabeli etapów (0145): dodaj krótką tabelę.
5. Kolumna statusu w docs/adr/README.md ma się zgadzać z treścią. 0125: status „Wdrożony” i przeniesienie do docs/adr/archiwum tak, jak zrobiono to z poprzednimi (sprawdź `git log --follow` jednego pliku z archiwum i odsyłacze). 0076: resztkę (limit pamięci w MiB) przenieś do 0132, ADR oznacz „Wdrożony; resztka w ADR-0132” i zostaw w spisie, dopóki użytkownik nie potwierdzi tekstur na telefonie.
6. Prosty polski, krótkie zdania, bez myślników em, bez „to nie X, to Y”. Bez identyfikatora modelu.
7. Po swojej części: `python3 -I tools/rejestry/rej.py index`, `pnpm -s exec vitest run tools/code-health tools/orkiestracja` tylko pliki dotyczące dokumentacji i tablicy (z VITEST_MAX_WORKERS=2), potem commit „docs(adr): …” ze stopką S/stopka.txt. Bez pusha.

## Pytania, które czekają na użytkownika
/root/.claude/pytania.md (graffiti na zabytkach; wejście Seki, mundurek i widoczne wszczepy; tytuł muralu; rewiry patroli).

## Ustalone przez orkiestratora
- 0142 i 0132 mają mówić to samo: moment wejścia nowej Seki czeka na odpowiedź użytkownika; C0 i C1 z 0142 można robić już teraz.
- 0137 E2: bez pytania; nagłówek „Golem v.XIV” razem z 0135, tekst pokazany użytkownikowi przy E2. 0137 E3: zostaje, zapytać po 0110 3c.
- 0079: E3f czeka na klucz podpisu; E3e zostaje, zdanie, że zmiana ostrości będzie pokazana na zdjęciach razem z „mniej pikseli z wyostrzaniem”. Dopisz etap pomiaru z telefonem użytkownika: koszt dodatkowego kadru (0138 E3), czas startu (0057), wnętrze (0046 D6) i podział pełnej mocy na części (`?koszt=moc`), a po nim etap „co ujmujemy”, zanim nowy wygląd stanie się domyślny.
- 0143: osobny wiersz na sterczyny i arkady koronki; P2 z listą warunków (fragment wzorcowy ≥8/10, 33 ms, G-2282, dwa kadry do użytkownika, decyzja o farbie i świetle na postaciach).
- 0116: G-1894 wyjęte z 6o jako mała osobna poprawka, bo czeka na nią 0139 E1.
- 0145: krok „czy reguła dłoni nad ziemią (#2190, #2196) i wyjątki Moriego (G-2254) są jeszcze potrzebne” po porcji obsady; 0075 etap 3 po niej.
