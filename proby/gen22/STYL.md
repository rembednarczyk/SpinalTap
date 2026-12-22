# Kierunek stylu od użytkownika (22.12, dosłownie)
„Dla generatora: Styl ghost in The Shell, widoczne modyfikacje ciała, dorzucam kilka grafik”.
Grafiki: `gen22/ref/1-protezy.png`, `2-helm.png`, `3-twarz-kamera.png`, `4-dlon.png`, `5-kregoslup.png` (wycięte ze zrzutów użytkownika, cudze prace, w większości oznaczone jako utworzone przez SI).
**Tylko inspiracja (ADR-0132 pkt 4):** nie trafiają do repo, nie są teksturą ani wejściem narzędzia. Bierzemy cechy stylu; nie odtwarzamy żadnej postaci z „Ghost in the Shell” ani z tych grafik.

## Co widać na grafikach (odczyt orkiestratora)
- **Twarz:** dorosłe, realistyczne proporcje kinowej anime z lat 90.: oczy mniejsze niż w VRoid, wyraźny grzbiet nosa z twardym cieniem, zarysowane usta, mocna szczęka i szyja z mięśniami. Spokojna, poważna mina.
- **Cień:** dwa, najwyżej trzy tony z ostrą krawędzią; duże płaty cienia dzielą twarz i tors; małe ostre błyski na skórze i włosach; krótkie kreskowanie przy fałdach.
- **Kontur:** cienki, ciemny, o zmiennej grubości; na skórze oszczędny, na mechanice gęsty (śruby, szczeliny, panele).
- **Kolor:** morska zieleń, granat i fiolet tła; ciepła skóra; akcent bursztynowy, miedziany albo pomarańczowy; kość słoniowa na obudowach protez; seledynowe światło ekranów. Ziarno filmu i lekka poświata to efekt obrazu, a nie tekstura postaci.
- **Modyfikacje:** kręgosłup z segmentów z rzędem miedzianych gniazd i wpiętymi kablami; protezy ramion i nóg (jasne skorupy, pod nimi ciemne siłowniki i tłoki, widoczne stawy); szwy i panele na skórze; świecące ścieżki pod skórą dłoni; hełm neuronowy z przyssawkami i przewodami; bransoleta z hologramem.
- **Ubranie:** proste i użytkowe (podkoszulek, spodnie robocze, pasek z klamrą, kurtka), żeby modyfikacja była czytelna.

## Skutki dla ADR-0132
- Modyfikacja jest głównym znakiem rozpoznawczym postaci: jedna duża, widoczna w sylwetce albo w kadrze rozmowy, z powodem w historii postaci (co straciła, kto montował, w jakim stanie). Kto nie ma modyfikacji, też coś przez to mówi.
- Preset `cyberpunk` dostaje te cechy. Decyzja użytkownika z 7.11 mówi o spójnym stylu VRoid, a ADR pkt 11 o dużych oczach. Styl „Ghost in the Shell” ma mniejsze oczy i dojrzalsze proporcje. To napięcie trzeba pokazać na obrazie obok Seki i zadać użytkownikowi jako pytanie z rekomendacją (np. nowe postacie w nowym stylu i stopniowe dociągnięcie obecnej obsady przez tekstury, kształt oczu i cieniowanie).
- Rozdziel, co należy do pliku postaci (kształt, tekstura, części), a co do renderu gry (progi cienia, kontur, ziarno, poświata). Zmiana renderu dotyczy całej gry i wymaga osobnej decyzji.

## Zamożność a wszczepy (użytkownik, 22.12, dosłownie)
„Generator: zależnie od stopnia zamożności będą też mieszkańcy którzy mają lepiej wkomponowane wszczepy i modyfikacje - to pewnie połączymy z żywą grą i planem na ich cykl dnia etc”
Pewne (słowa użytkownika): stopień zamożności decyduje, jak dobrze wszczep jest wkomponowany w ciało; dotyczy mieszkańców; łączy się z cyklem dnia.
Reszta to propozycje orkiestratora, tak je oznacz w ADR-ze:
- **Cztery poziomy wykonania tej samej części:** (1) z odzysku: niedopasowany kolor i rozmiar, kable i siłowniki na wierzchu, ślady napraw; (2) seryjny: pełne osłony, widoczne szwy, marka; (3) służbowy: jednolity, z numerem firmy; (4) na miarę: w kolorze skóry albo jak biżuteria, cienkie szwy, zdradza go zbyt równa skóra, błysk oka lub linia przy szyi. Ktoś bez wszczepu to osobny przypadek (nie stać go albo nie chce).
- **Generator:** poziom jest parametrem części (osłony, szczeliny, kable, materiał, zużycie), a kształt nośny i mocowanie do kości zostają wspólne. Jedna część daje wtedy cztery wersje zamiast czterech modeli.
- **Czytelność:** z daleka bogaty wszczep jest z założenia słabo widoczny, więc zamożność musi czytać się też z ubrania i postawy. Sprawdzić na widokach 3, 10 i 25 m.
- **Żywa gra, fakty z kodu:** tłum (ADR-0041, `packages/sim/src/world/crowd.ts`) ma liczebność z godziny i profilu miejsca, wygląd z ziarna, i nie jest zapisywany. Zamożność może wynikać z ziarna, profilu miejsca i godziny, z osobnego strumienia losowego, żeby nie zmienić dzisiejszych ludzi; wpływ na złoty hash sprawdzić przed budową. Nazwani mają poziom z ręki, plan dnia z `packages/sim/src/content/schedules.ts`.
- **Zakres:** nie wraca plan 1200 mieszkańców z ADR-0081 (zamknięty 22.12 za zgodą użytkownika). Dwunastu bywalców dostaje poziom i modyfikację z ręki, tłum dostaje udziały poziomów według miejsca i pory.
- **Poza ADR-0132** (osobna pozycja): skaner pokazuje markę i klasę wszczepu, tani wszczep łatwiej zhakować.

## Ocena użytkownika po pierwszych arkuszach (22.12, dosłownie)
„Super, modele idą w dobrą stronę i zgadzam się z uwagami, pracujemy dalej”
Uwagi, z którymi się zgodził, w kolejności dla etapu poprawek i dla ADR-0132:
1. Twarz z dzisiejszych modeli nie pasuje do mechaniki (młoda, duże oczy): nowa głowa w stylu z tej karty.
2. Mechaniczna dłoń jest kanciasta, płytka na wierzchu wygląda jak pudełko: zaokrąglić, podzielić na śródręcze i kciuk, zwęzić do nadgarstka.
3. Ręka opuszczona blisko ciała wciska siłownik w pachę (do 13 mm przy 78 stopniach): zmienić kształt albo położenie siłownika.
4. Kable rozciągają się przy pochyleniu do 2,6 raza: własny łańcuch kości `J_Sec_*`.
5. 17 materiałów przy celu 5: łączenie jest warunkiem odbioru.
Sprawdzone tylko w Blenderze: przed przyjęciem potrzebny obraz z rendera gry.

## Cieniowanie (użytkownik, 22.12, dosłownie)
„Na daną chwilę nowy Mori w cieniowaniu arkuszowym to dobry kierunek, czekam na Seki”
Chodzi o lewą górną część `glowa2/arkusz_rozmowa.png` („Mori B i Seki, cieniowanie arkuszowe”). Arkusze do pokazania robimy w tym cieniowaniu; wersja „jak w grze” zostaje obok jako kontrola. „Na daną chwilę” znaczy kierunek, a nie ostateczne przyjęcie. Żeby gra tak wyglądała, trzeba zmienić render postaci (progi cienia, jasność, kontur), co dotyczy całej gry: osobny krok z próbą w prawdziwym renderze i osobną zgodą.
