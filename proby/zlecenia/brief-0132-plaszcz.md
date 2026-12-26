# ADR-0132 E3f, PR 4: próbny płaszcz do kolan na łańcuszkach kości
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Podstawa: ADR-0132 („Fartuch na łańcuszkach”, wiersz E3f), docs/decyzje.md:746 i umiejętność `generator-postaci`. Worktree /home/user/SpinalTap/.claude/worktrees/plaszcz, gałąź feat/adr0132-e3f-plaszcz, baza origin/main (fartuch jest w main jako #2104). Mori do odbudowy w ok. 35 s: `head.py --out … --hair A`, potem `garmentbuild.py --card chars/mori/karta.json --ubrania … --baza glowa.vrm`; gotowe pliki na gałęzi kopii `proby/generator-22-12`, katalog `proby/gen22/mori/` (tylko odczyt przez `git show`).

## Decyzja użytkownika (24.12)
„Wydaje mi się, że z nowymi modelami i fizyką płaszcze mogą wrócić.” Tylko postacie z generatora i tylko z ruchomymi połami; dawne sztywne płaszcze zostają usunięte. Pierwszy płaszcz jest próbą: użytkownik ogląda film, zanim cokolwiek trafi do gry. Nosić go będą Kurosawa, Ume i część mieszkańców; „Ostatni kurs” Seki bez zmian.

## Cecha (obraz)
Jeden płaszcz do kolan z karty ubrania: ramiona, rękawy, kołnierz, dwie poły z przodu, rozcięcie z tyłu, rozpięty. Góra przylega do ciała jak dzisiejsze ubrania, a poły od bioder w dół wiszą na łańcuszkach tego samego mechanizmu co fartuch (`sheet-*.ts`, `chains.py`). Pod spodem koszula i spodnie z kart. Dwie dorosłe postacie próbne: mężczyzna o budowie Kurosawy i kobieta o budowie Ume (wiek i sylwetka z ich kart albo z istniejących modeli). Cięcie własne, nie z istniejących gier ani filmów.
- Poły w chodzie i biegu idą za ruchem i wracają bez szarpnięcia; w siadzie leżą na udach albo zwisają po bokach; w kucaniu nie wchodzą w podłogę; w zwrocie zostają trochę z tyłu.
- Spodnie i nogi nie wychodzą przed materiał (0 cm² w każdej klatce, jak w fartuchu), poły nie wchodzą w siebie nawzajem ani w ręce wiszące przy ciele.
- Brzegi gładkie: próg jak w fartuchu, z wzoru z Blendera (`clothsim.py`, `wzor.py`).
- Najpierw sprawdź, ile da obecny mechanizm bez nowych rodzajów więzów. Nie przepisuj solvera fartucha; testy i liczby fartucha mają się nie zmienić.

## Koszt
Podaj czas procesora na postać i klatkę wobec fartucha (0,06 do 0,11 ms), liczbę kości, trójkątów i materiałów. Budżet postaci z ADR-0132 bez zmian. Na `low` i dalej niż `sheetReach` wersja nieruchoma. Policz, ile takich płaszczy naraz mieści się w 0,5 ms: od tego zależy udział w tłumie, o którym rozstrzygnie użytkownik.

## Film
S/0132-plaszcz/film{N}.mp4 (do 60 s, do 15 MB) i ark{N}.png: na górze wzór z Blendera, na dole silnik gry; stanie, chód, bieg, zwrot, siad, kucanie; z przodu i z boku; każda postać osobnym ujęciem. Nagrywaj po jednej postaci i jednym ruchu, części po ok. minucie.

## Ograniczenia
Zwykła gra bez zmian: płaszcz nie wchodzi do obsady ani tłumu. Pasek i sprzączka, jeśli są, zwykłe. Dzieci płaszcza z łańcuszkami w tej próbie nie mają. Kolizje: paczka rąk (`arm-*.ts`, `character-animation.ts`) i tułów (po niej): nie ruszaj; nic w `npr/*` i `mapcity/*`.
