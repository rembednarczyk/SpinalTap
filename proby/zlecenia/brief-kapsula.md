# Brief: krótki projekt „Kapsuła, mieszkanie Seki”
Najpierw przeczytaj `brief-rules.md` obok tego pliku (zasady ogólne). To projekt, bez kodu gry.
Worktree: `/home/user/SpinalTap/.claude/worktrees/rejestr-1374` (tylko czytasz). Wynik zapisujesz WYŁĄCZNIE do pliku podanego w poleceniu.

Decyzja użytkownika 23.12: „Tak, kapsuła na Jezuickiej jako mieszkanie Seki”. Kolejność: po „pokojach, które pamiętają” dla kliniki i Koi.

## Przeczytaj
- `docs/pomieszczenia/capsule.md`, ADR-0063 (etap 3, nota o kryjówce), ADR-0061 (autozapis), ADR-0099, `docs/zasady-lokacji.md`
- `docs/plany/pomysly-23-12/pokoje.md` (sąsiedni mechanizm: użyj go, nie buduj drugiego) i `poprzednio.md` jako wzór formy i długości
- kod: `packages/sim/src/content/capsule-{room,detail}.ts`, `room-detail-scenery.ts`, `engine/src/renderer/rooms/capsule-*`, zapis i wczytywanie, interakcje, ekwipunek, sen i pora doby (sprawdź, czy istnieją), `packages/narrative/ink/pl/*.ink` pod kątem tego, gdzie Seki dziś mieszka
- `docs/decyzje.md` grep: Seki, kapsuła, kryjówka, zapis, pora doby; plan fabuły i karta Seki

## Pytania, na które projekt odpowiada
1. Od kiedy Seki tu mieszka: od początku gry czy od wydarzenia? Zgodność z całym ink (cytaty z plikiem i linią), także z „mieszkałaś” w `m3-echo.ink:50`. Seki ma 27 lat.
2. Co gracz w domu ROBI, w najmniejszym sensownym zakresie. Kandydaci: łóżko (odpoczynek, zapis, przesunięcie pory doby), skrytka w skrzyni, zmiana ubrania, rzeczy zmieniające się z fabułą. Każdy: co już jest w kodzie, koszt, wpływ na zapis i złoty hash. Wybierz zakres pierwszej wersji i powiedz, co odpada i dlaczego.
3. Co w pokoju stoi: które rzeczy obcego lokatora znikają, co je zastępuje, co mówi o Seki. Rzeczy konkretne i uzasadnione fabułą; dopiski oznaczone jako dopiski. 2–3 stany pokoju z fabuły.
4. Jak gracz się dowiaduje, że to dom (nazwa na mapie, wpis, kwestia), bez wyskakujących okien. Teksty PL i EN przykładowe, po polsku naturalnie.
5. Co z pościgiem: pokój to ślepy zaułek. Czy odpoczynek i skrytka działają przy poszukiwaniu?

## Forma
Jak `poprzednio.md`: Cel dla gracza; Co już jest w kodzie (ścieżki); Jak działa; Teksty PL i EN; Zapis i złoty hash; Podział na PR-y (właściciel, rozmiar, zależności); Przyjęcie (sprawdzalne, progi w obie strony, mutacje); Czego nie robimy; Ryzyka; Krytyka. Do 90 linii. Bez myślników em i bez „to nie X, to Y”.
Osobna sekcja „Do użytkownika”: tylko nowe zachowania gry, na które decyzja „mieszkanie Seki” sama nie odpowiada, każde z rekomendacją. Pusta, jeśli takich nie ma.
