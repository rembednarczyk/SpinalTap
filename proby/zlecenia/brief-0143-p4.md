# P4: karp nad Neon Koi, patronka na klinice, akwarium w witrynie Neon Koi (ADR-0143)
Przeczytaj /tmp/claude-0/s/999399459739/scratchpad/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Decyzja użytkownika 28.12 w docs/decyzje.md: najpierw SZKICE, budowa dopiero po jego wyborze.

## Skąd brać wzór
- Akwarium: S/wizja/src/variants/pelna-moc/materialy.js, typ okna 6 (od linii 90) i funkcja `ryba` (linia 66); wnetrza.js mówi, które okna je mają.
- Karp i patronka: S/wizja/src/variants/polichromia/{elewacje.js (klinika, koi, szczytKoi), rzezba.js, patroni.js (PATRONI.chirurzka)}. Polichromia to inny wariant wizji: bierz z niego kształt i pomysł, a barwy, kreskę i światło z „pełnej mocy”.
- Zdjęcia wizji: S/wizja/shots/pelna-moc-*.png; nowe ujęcia S/wizja/shot.mjs.
## Miejsce w grze
- Neon Koi w66330644: front 21,3 m, dwa nierówne szczyty na krawędzi tarasu, między nimi miejsce; za nim nadbudowa akwedukt cofnięta o 3 m, jej środkowy łuk jest ciemny i ma neonową obwódkę (`superstructure/types/akwedukt.ts`, `facade2077/story.ts`). Neon NEON KOI wisi 1,9–3,1 m nad drzwiami.
- Klinika w67499277: trzecie przęsło na piętrach 2–3 jest wolne (`facade2077/assigned.ts:18` mówi o hologramie, ADR o modelu).
- Wnętrze Neon Koi istnieje (ADR-0038), więc akwarium w witrynie nie może zasłonić drzwi ani kłócić się z tym, co widać przez szybę; ustal to na zdjęciach.
## Szkice (ta porcja)
Na zdjęciach z gry (`pnpm podglad`, `?look=full,elewacje`, 22:00 w deszczu i 13:00) nanieś: karp w trzech wersjach (rzeźba z blachy i neonu, sam neon z rurek, hologram), patronka w dwóch (płaskorzeźba w kapliczce, hologram), akwarium w jednej, z kodu wizji. Przy każdej: wymiary w metrach, cena w trójkątach i światło w procentach ściany (limit 2%), co się rusza, widok z 10, 40 i 80 m. Najwyżej 2 tys. trójkątów na karpia i 1,5 tys. na patronkę; sprawdź wolne miejsce w komórce.
Patronka to dorosła lekarka w fartuchu i płaszczu, spokojna poza, bez ciała na pokaz. Bez znaków prawdziwego kultu: to miejska patronka szwów, nie święta z ołtarza.
Zdarzenia gry: drony, latarnie, kurtyny neonów i kable nie przecinają karpia; skaner go nie podświetla.
Wynik: S/pm/p4/szkice.png (podpisy po polsku), S/pm/p4/raport.md z rekomendacją. Bez zmian w repo, bez pusha.
## Dopisek 28.12 15:00: szkice PRZYJĘTE przez niezależną ocenę, użytkownik wybiera
Budowa dopiero po jego odpowiedzi. Uwagi do budowy: karp i patronka A mają w szkicu ręcznie ustawioną jasność, zacznij od próby z prawdziwym światłem gry i dolicz reflektorki do limitu; patronka: czepek chirurgiczny w zieleni rękawiczek zamiast czapki, która wygląda jak lotnicza pilotka, lupy mniejsze albo zdjęte; kapliczka 0,15 m niżej, węziej lub w lewo od rynny (x ok. 327), kabel (324,67; 7,83; -73,09) i lampiony przewiesić, wsporniki gzymsu x 325,35 i 325,95; akwarium jaśniejsze, średnio ok. 0,6 (wizja 0,59-0,62, szkic 0,44), turkusowe odbicie na bruku ma zostać (szkic spadł z 0,19 na 0,07); sprawdź wolne miejsce w komórce mapy i widok od środka baru.
## Decyzja użytkownika 28.12: karp A i wypływający hologram
„Ryba neon koi: wariant A, a z niego co jakiś czas "wypływa" w stronę deptaku hologramowa ryba”.
- **Rzeźba A** (szkic robocze/karp.mjs) wisi na stałe: ogon i płetwy ruszają się powoli.
- **Hologram** (wygląd ze szkicu C, ten sam kształt co rzeźba): neon rzeźby przygasa i przebiega po nim fala, z rzeźby odrywa się półprzezroczysta ryba, płynie łukiem nad deptak, zawraca albo rozprasza się w łuski światła. Punkt wyjścia do obejrzenia: co 45-75 s, przelot 10-14 s, długość ryby ok. 11 m na początku, tempo spokojne. Czas z zegara świata gry, więc w pauzie stoi, a dwóch graczy z tą samą godziną widzi to samo; bez Math.random.
- **Tor:** w wolnej przestrzeni między kurtynami neonów, lampionami, kablami i latarniami, wysokość taka, by ryba była widoczna z deptaka od kliniki do Koi i z 80 m; bez przecinania ścian, dronów i ludzi. Zmierz tor na siatce miasta jak w robocze/koli.mjs. Gdy nie ma wolnego toru, pokaż najlepszy i co trzeba przewiesić.
- **Światło:** barwna poświata na mokrym bruku i ścianach idzie z rybą, w granicach istniejącej siatki światła neonów, bez nowej lampy sceny; bez błysków (nic szybszego niż 2 Hz). Limit 2% ściany dotyczy rzeźby; hologram to zjawisko chwilowe nad ulicą, podaj jego jasność osobno.
- **Dzień:** hologram słabszy i rzadszy albo tylko od zmierzchu: pokaż obie wersje na arkuszu, rekomenduj.
- **Telefon (`low`):** ten sam lot, prostszy shader, najwyżej jedno rysowanie. Koszt poza przelotem równy zeru.
- **Tylko obraz:** symulacja, zapis i skaner o nim nie wiedzą. Dźwięk: propozycja w raporcie, bez dodawania.
- **Dla użytkownika:** film 15-20 s całego przelotu z deptaka i z dachu, przed scaleniem.
## Decyzja użytkownika 28.12: akwarium i szyld NEON KOI
„Akwarium jaśniejsze, oraz trzeba podnieść szyld "Neon Koi" i najlepiej dopasować go wizualnie”.
- **Akwarium wchodzi**: trzy okna, średnia jasność ok. 0,6, turkusowe odbicie na mokrym bruku zostaje (dziś 0,19 pod środkowym oknem, w szkicu spadło do 0,07; cel co najmniej 0,15).
- **Szyld** (dziś `packages/sim/src/content/interiors.ts`, `neon(6.9, 3.5, 1.5, …, "NEON KOI")`) wisi 1,9-3,1 m nad drzwiami i zasłania górę dwóch okien. Podnieś go całkiem ponad okna, pod gzyms, środkiem nad drzwiami. Zmierz wolny pas ściany między górą okien a gzymsem; gdy jest niższy niż szyld, zrób szyld niższy i dłuższy albo wysuń go przed gzyms na wspornikach. Nie zasłania okien piętra ani innych szyldów.
- **Sąsiedni szyld „BANK POWSZEDNI”** wisi dziś nad trzecim oknem Koi: sprawdź, czyj jest i czy oba się mieszczą. Gdy się biją, przesuń bank nad jego własny lokal; jeśli to zmiana danych mapy, opisz ją osobno (kurator).
- **Wygląd szyldu dopasowany do karpia**: ta sama rodzina co rzeźba A, czyli litery z rurek neonu w koralu i różu karpia na ciemnej blasze z łuską, mały zarys ryby albo fala pod napisem. Bez dzisiejszej prostokątnej czarnej tablicy. Pokaż dwie wersje na arkuszu obok dzisiejszej, z karpiem i akwarium w tym samym kadrze (10 m, 40 m, 13:00 i 22:00). Napis czytelny z 40 m.
- Szyld świeci w limicie 2 % ściany razem z karpiem A (karp ma 1,3 %). Różowe światło ma padać spod nowego miejsca szyldu na ścianę i bruk; źródła w `renderer/mapcity/neon-sources.ts`.
- Pilnują tego: `tools/glitch-scan/test/{sign-cornice,drawn-walls}.test.ts`, `packages/engine/src/audio/radio-speakers.ts` (głośnik szuka etykiety „NEON KOI”, etykiety nie zmieniaj).
- Wchodzi za `?look=full` razem z karpiem i akwarium. Jeśli położenie szyldu jest w danych gry, podniesienie działa też w zwykłym wyglądzie; to w porządku, napisz o tym w opisie PR.
## Kolizje porcji koi-witryna (28.12, 17:10)
Równolegle: `malunek` zmienia `renderer/mapcity/facade2077/*`, `wall-wear*`, `worn-mark.ts` i elewację Koi (pas sieci nad parterem, bonie, panele): w tych plikach zmieniaj jak najmniej linii, a na arkuszu szyld ma nie wchodzić na pas wzoru, który tam przyjdzie (gałąź feat/adr0143-p3a3-malunek, worktree malunek, tylko odczyt). `tulow` (#2162), `pauza` (#2161) i `okna3` nie ruszają witryn. Zegar animacji ryb i bąbli bierz z zegara świata z #2161 (w pauzie stoi); do scalenia tej zmiany użyj zegara, którego używają dziś okna sklepów, i zapisz to w raporcie. Patronki ta porcja nie dotyczy. Decyzje w starszej części briefu o „szkicach” są już zamknięte: karp A, akwarium tak.

## Dopisek 28.12, 19:20 (orkiestrator, osobna porcja koi-witryna-finisz PO wyborze użytkownika; trwające domknięcie i jego kontrola nie zmieniają obrazu)
Obraz przyjęty w wersji A „łuska”; wybór A albo B należy do użytkownika (pytanie wysłane), więc wersji B nie kasuj z S/pm/koi1. Użytkownik prosił o akwarium JAŚNIEJSZE, a odbicie na bruku wyszło słabsze niż dziś. W finiszu popraw wąsko: odbicie samego akwarium o 15-25 % mocniejsze (0,16-0,18 pod oboma oknami), nocą blacha szyldu ok. 0,5 dzisiejszej jasności, bez akwarium w szparze nad drzwiami, odstęp NEON i KOI szerszy o ok. 30 %, płetwa grzbietowa ryb trójkątna i niższa, bąble 0,028-0,030 m. Nic poza tym. Pokaż jedno zdjęcie przed i po tej poprawce.
Przy domknięciu finiszu zamknij też nieblokujące uwagi z S/pm/koi1/kontrola-kodu2.json: skąd jest 270 m² (ściana ma 247 m²; z karpiem szyld A 2,04 %, więc policz limit 2 % uczciwie i zostaw zapas dla porcji koi-karp), cztery luki testów rysunku, nazwa testu lustrzanego odbicia, zdanie o `?look=okna`.

## DECYZJA użytkownika 28.12, 20:40: szyld B „fala”
„szyld Neon Koi fala”. `KOI_SIGN` = `wave`; wersja `scales` znika z kodu razem z testami, które pilnowały tylko jej. Kształt przyjęty: różowe litery na falującym grzbiecie z łusek, karp na końcu. W finiszu, zamiast punktów o tablicy A z dopisku z 19:20, popraw słabości wersji B bez zmiany pomysłu:
- **Okna piętra wolne:** litery i karp kończą się co najmniej 3 cm pod parapetami (dziś 5-6 cm ponad nimi i 5 cm na szybach): niższa fala, litery niższe najwyżej o 10 % albo całość niżej, byle szyld nie wszedł na łuki i szyby parteru.
- **Czytelność z 40 m na różowej ścianie:** różowa rurka ma się odciąć od muru. Kolejno próbuj: ciemny kontur rurek i ciemniejszy grzbiet, łagodniejszy różowy odblask na ścianie zaraz za literami, rdzeń rurek jaśniejszy. Bez pełnej tablicy za literami, bo to byłaby wersja A. Cel: litery do ściany co najmniej 1,6 raza na kadrze 40 m nocą i 1,8 w dzień, oba słowa rozdzielone także z ukosa (odstęp szerszy o ok. 30 %).
- **Światło:** najwyżej 2 % ściany razem z rzeźbą karpia, liczone od ściany bez szczytów (247 m²), z zapasem 0,1 punktu. Dziś z karpiem 2,16 %, więc trzeba zejść szyldem.
Punkty wspólne z dopisku zostają: odbicie na bruku 0,16-0,18, brak akwarium w szparze nad drzwiami, płetwy, bąble.

## Dopisek orkiestratora 29.12 06:55, tylko etap DOMKNIĘCIE karpia (koi-karp)
Koi-witryna (#2173, edc87edd9) i mural (#2180, 5ea9728de) są już w main, a gałąź karpia stoi na starszych commitach koi. **Zanim** zrobisz poprawki i testy: `git fetch origin main && git merge origin/main` (bez rebase). Konflikty: `npr/toon-material-factory.ts`, `renderer/prop-views.ts`, `renderer/koi-sign.ts` (add/add: bierz wersję main i dołóż tylko to, co dodał karp), migawka `nadbudowy-2077.png` (weź z main, potem odśwież lokalnie jednym testem e2e i obejrzyj obok wersji z main). Po scaleniu puść w całości testy facade2077*, koi*, wall-mural, mural-texture, lantern*. Zapas 14 frontów to 21 wierzchołków z 36 000 i 23 trójkąty na telefonie: karp nie może ich zużywać (własna siatka). Nowy zasób w public ma mieć wpis w credits.ts, nowy *.generated.ts wpis w tools/map-przelicz/test/tables.test.ts.
Filmy końcowe nagraj z wersji po scaleniu z main: S/pm/koi2/film-koniec-deptak.mp4, film-koniec-dach.mp4 i arkusz dnia ark-koniec-dzien.png; użytkownik ogląda je przed scaleniem PR-a. Test: żadna kolumna patrolu dronów nie leży bliżej niż 2,5 m od toru ryby.
