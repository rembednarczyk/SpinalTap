# ADR-0143 P3a-3 c: zdobienia (pola sieci, kartusz z koziołkiem, sztuki detalu)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree i gałąź: w S/porcje.json, wpis p3a3-c, z najnowszego origin/main. Praca CIĘŻKA.
Ten plik jest pełny; starsza wersja z historią: S/brief-0143-p3a3c-stary.md (nie musisz jej czytać).

## Cel
Fasady przy klinice i Neon Koi mają mieć ozdoby z wizji: 8/10 obok S/wizja/shots/pelna-moc-zdobienia.png i -zdobienia-pion.png. Wzorzec w kodzie: S/wizja/src/variants/pelna-moc/ozdoby.js, S/wizja/src/kit/{ornament*,detal,fasady}.js. Karta: docs/plany/karta-wizji.md. Przenosisz wzory, nie projektujesz od nowa. Przed pracą przeczytaj w ADR-0143 wpisy P3a-3 (a2, w, b) i nagłówek `npr/worn-mark.ts`.

## Co już jest w main (nie pisz drugi raz)
Ściany wariantu 2 z ubytkami, wypukłe pola sieci w ramkach i pas nad parterem, wstawki elektroniczne, mural patronki, ściany dzielnic, ściany nadbudów z płyt i rdzy (#2204), szyld i karp Neon Koi. Wszystko za `?look=elewacje`.

## Zakres
1. **Pola sieci i ramki:** porównaj z wzorem na klinice i domach rodziny Sieć; dołóż to, czego brakuje (gwiazda, serca, koło między oknami, fryz nad portalem, świecąca attyka z siecią nad kliniką). W shaderze, z miejscem z planu okien.
2. **Kartusz z koziołkiem** nad portalem kliniki (tarcza, winorośl, złocone detale, dwa spływy po bokach), prostszy na głównych frontach z listy `blisko`. Osobny commit. Najpierw sprawdź `cartouche` z `landmarks/classicist.ts`. Koziołek z herbu miasta, zatwierdza kurator: oddaj mu kadr z 3 m.
3. **Sztuki detalu:** naczółki, zworniki, ząbki gzymsu, konsole balkonów, głowice pilastrów, tralki. Wypisz, co wizja ma na tych domach, a gra nie, z ceną w trójkątach, i zbuduj od najbardziej widocznych.
4. **Resztki po ścianach** (tylko te):
   - S/pm/p3a3a/ocena-runda2.txt, wady 7, 9 i 12;
   - Ramen: ciemna cegła nocą jaśniejsza o 20-25 %, lewa łata;
   - Plaster: rynna przecina łatę; ciemne plamy pod gzymsem na `low` słabsze o 25-30 %;
   - klinika: pas wzoru słaby z 17-26 m; Neon Koi: pociągnięcia pędzla słabsze o 30 %;
   - G-2268: czarna kreska wokół tarczy Koi, ukośna rysa na Akwedukcie, kanciaste obręcze zbiorników (gładkie normalne, bez nowych trójkątów, jeśli się da);
   - komentarz w `npr/painted-ink.ts`: „The finer rings are a crease's alone” ma brzmieć „The outermost rings are a crease's alone”.
Poza zakresem: nowe bryły nadbudów (reszta G-2087), światło, grunt, odbicia, farba, okna.

## Limit siatki (decyzja użytkownika 29.12: „zwiększyć limit siatki, aby przeszły”)
Zbuduj, zmierz, dopiero wtedy podnieś limit w `packages/engine/test/facade2077.test.ts`: zmierzona wartość plus najwyżej 5 %. Granica bez pytania: 45 000 wierzchołków i 22 500 trójkątów na 14 frontów, 3200 trójkątów w wersji telefonu i 3200 na jeden dom. Więcej: oddaj obraz i liczbę. Osobny commit z powodem, liczbą przed i po i cytatem decyzji. Istniejących frontów nie odchudzasz. Limit miasta 2,5 mln wierzchołków i 2 % światła na froncie zostają; podaj zapas miasta po zmianie. Zamyka G-2222.

## Warunki przyjęcia
- Bez `elewacje` 0 różnych pikseli. Zabytki i miejsca pamięci bez zmian. Ozdoby nie wchodzą na okna, drzwi, szyldy, tablice nazw, wstawki, mural ani pole hologramu kliniki.
- Bez migotania w marszu i obrocie; wzór gaśnie, zanim zacznie migotać. Kreska bez podwójnego obrysu.
- Na telefonie (`quality=low`) ozdoby widoczne z 10 m; drobne sztuki z daleka może zastąpić malunek.
- Koszt klatki i pamięć przed i po na high, medium i low, kadry `zdobienia` i `prog`, bez karty graficznej, mediana z trzech.
- Arkusz: wzór | dotąd | teraz, `?look=full,elewacje` bez farby, noc w deszczu i 13:00, portal kliniki z 3 m, telefon. Zdjęcia na GitHubie (S/zdjecia-ci.md), lokalnie pojedyncze kadry (S/podglad-zywo.md).

## Kolizje
`ruch` (postacie, clips, model-rig), `alchemia` (renderer/alchemia), `poscig` (packages/sim): tych plików nie ruszasz.

## Dopisek 29.12, 20:15: start i uwagi z kontroli #2204
- #2204 jest w main (a8fdf57a8), worktree `zdobienia` stoi na nim. Biegną równolegle `ruch`, `alchemia`, `poscig`.
- Karp i stalowe litery Neon Koi mają ten sam znak w kolorze co nadbudowy (`SUPER_MARK`), więc w dzień dostały rozjaśnienie 1,45-1,75. Porównaj w dzień karpia z przyjętym obrazem (S/pm/p3a3b/ci3/przed i po, `dzien-dach`) i przywróć mu przyjęty wygląd, jeśli różnicę widać z ulicy.
- Dopisz trzy testy: alfa 0,8825 nie wchodzi do `superSkin` (`toon-panes.ts`), ramka i gaśnięcie skrzynki nadbudowy, oraz „far” w `it.each` w `town-walls-city.test.ts`.
- W ADR-0143 nanieś gotowe poprawki tekstu z S/adr-p3a3b-tekst.diff (`git apply`).

## Runda 4 (wąska), zgoda użytkownika 29.12 („Tak, zrób czwartą rundę”): portal kliniki
Zakres z oceny 3 (S/pm/p3a3c/ocena3.json, wzór portalu z bliska: S/pm/p3a3c/ocena3/wz-portal.png i wz-kart.png, usterka kolumny: ocena3/bok-22.png): 1 tarcza w zaokrąglonych zwojach, bez zębów, jasna; 2 spływy jako belki łukowe z walcami i prześwitem; 3 podwójna przerywana linia na prawej kolumnie; 4 kolumny pełne, z głowicą, pierścieniem i cokołem; 5 tył tarczy; 6 złoto; 7 ażurowa, jaśniejsza koronka na dachu; 8-9 jaśniejsza nić pól i fryzu. Do tego drzwi z szybami i krzyżami, bo stoją w środku portalu. Limit siatki 45 000 wierzchołków (dziś 41 459). Ocena ma też objąć `look=full` bez `elewacje`.

Kolejność: 1-4 i drzwi najpierw, bo z nimi portal stoi albo pada; potem 5-9. Wady 10-15 tylko, gdy zostanie siatka. Sprawdzaj portal na bieżąco z trzech miejsc (przód 8 m, bok 5 m, ulica 13 m) obok wizji, zanim zbudujesz arkusz. Wejście do kliniki, strefa drzwi i ich zachowanie w grze bez zmian: drzwi zmieniasz tylko w obrazie. Zapytaj sam siebie przed oddaniem, czy tarcza z 13 m wygląda jak jasny kartusz w zwojach.

## Zamknięcie, decyzja użytkownika 30.12: „Same okna w drzwiach muszą mieć głębię spasowaną z sąsiednimi oknami, wykonaj znalezione poprawki i wtedy możemy scalać”
1. **Głębia szyb w drzwiach kliniki.** Dziś (`renderer/clinic-door.ts`) szyby to płaski róż z krzyżem. Mają pokazywać to samo wnętrze co sąsiednie witryny: ten sam pokój, ta sama głębokość tylnej ściany, podłoga i sufit na tej samej wysokości, światło i barwa, tak samo przesuwające się przy marszu (shader `npr/toon-shops.ts` `shopRoom`, `npr/toon-panes.ts`). Sprawdź: linia podłogi i tylnej ściany przechodzi z lewej witryny przez drzwi do prawej bez skoku, z przodu z 8 m i z obu boków pod kątem ok. 45 stopni. Krzyże leżą na szybie, przed wnętrzem. Działa też na `low` i w dzień. Otwieranie drzwi i wejście bez zmian; sprawdź je w grze.
2. **Wszystkie poprawki z oceny 4** (S/pm/p3a3c/ocena4.json, wady 1-13, 15 i 16, z podanymi liczbami). Wada 14 (koronka na dachu): prześwit i ciągła listwa, jeśli da się w shaderze bez nowych trójkątów; sterczyny i arkady zostają na później. Wada 17: bez `elewacje` obraz ma być jak w main, wyjaśnij różnicę 0,4-1,5 % pikseli.
3. Granica 22 500 trójkątów, 45 000 wierzchołków i 3200 na telefonie zostaje. Zwoje i akcenty mieszczą się w niej albo idą w malunek; możesz odzyskać trójkąty z niewidocznych tyłów portalu.
4. Kolumny wystają 25 cm: sprawdź, czy Seki i przechodnie nie wchodzą w trzon ani cokół. Jeśli wchodzą, dodaj kolizję tylko w obrysie cokołu i sprawdź przejście pieszych oraz strefę drzwi.
