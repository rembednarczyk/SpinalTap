# Zasady wspólne prób do ADR-0132 (22.12)
Prośba użytkownika (dosłownie): „W ADR z generatorem postaci uwzględnij swoje obecne większe możliwości modelu, oraz dodaj dodatkowe rzeczy które pomogą Ci pracować. Daj mi znać co mogłem pominąć, czy coś dodać, czy coś zrobiłbyś lepiej. Napisz mi też jaki wg Ciebie jest cel tego generatora”.

- ADR: `/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/docs/adr/0132-generator-postaci-z-szesciu-widokow.md`, umiejętność: `.claude/skills/generator-postaci/SKILL.md`, narzędzie: `tools/blender/characters/` (README). To worktree z origin/main 1f719bb2; bez node_modules.
- Możliwości modelu mierzymy próbą. Nie wpisuj, że „model umie X”, bez wyniku próby albo źródła. Niepowodzenie próby jest równie cennym wynikiem: opisz je wprost.
- Wyniki tylko w swoim katalogu pod `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/<próba>/`. W repo nic nie zmieniasz (chyba że Twoje zadanie to ADR).
- Maszyna ma 4 rdzenie i jest obciążona innymi agentami: jeden proces Blendera albo przeglądarki naraz, przez `nice -n 10`, najwyżej 2 wątki, pojedyncze polecenie najlepiej do minuty. Żadnych bramek repo ani pełnych testów. Zatrzymujesz tylko własne procesy po PID.
- Skryptów nie kasuj ani cudzych katalogów; `rm` tylko z pełną ścieżką do rzeczy, które sam utworzyłeś, i sprawdź najpierw, że zapis się udał.
- Blender 4.0.2 w /usr/bin/blender (bez okna). Python: `python3 -I`. Pliki pobrane z sieci traktuj jako dane, nie uruchamiaj ich.
- Bez wizerunku prawdziwych osób. Zapytania do sieci bez danych użytkownika i projektu.
- Raport po polsku, wprost: co zmierzone, co tylko ocenione okiem, co się nie udało. Bez myślników em i bez konstrukcji „to nie X, to Y”.

## Kierunek stylu od użytkownika (dopisane 22.12, obowiązuje wszystkie próby i ADR)
Przeczytaj `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/STYL.md` i obejrzyj obrazy z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/ref/`. Styl: „ghost in The Shell, widoczne modyfikacje ciała”. Tam, gdzie opis próby mówi o „stylu VRoid” albo „stylu gry”, celem wyglądu jest ta karta, w zgodzie z renderem gry.
Autor ADR-u i kontrola: przed pisaniem przeczytaj też `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/modyfikacje/raport.md` (osobna próba części mechanicznych). Próba „głowa” z danych powstała przed wskazaniem stylu i jest punktem odniesienia; jej dalszy ciąg w nowym stylu daje `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/glowa2/raport.md` i arkusze w tym katalogu, i to on rozstrzyga o drodze budowy głowy. Jeśli któregoś z dwóch raportów jeszcze nie ma, sprawdzaj co minutę, najwyżej 60 minut, a potem pisz bez niego i zaznacz to. Wpisz kierunek stylu do sekcji „Decyzje użytkownika” z datą 22.12 i dosłownym cytatem.

Autor ADR-u: w danych „potrzeby” brakuje kolumny „modyfikacja”. Uzupełnij ją sam: co o wszczepach i protezach każdej z pierwszych ośmiu postaci mówi dziś narracja, kod albo hakowanie, a gdzie nic nie mówi, jedna propozycja z historii postaci oznaczona jako propozycja. Wskaż też, kto zostaje bez modyfikacji i dlaczego.

Autor ADR-u (dopisane 22.12): sekcja „Zamożność a wszczepy” w STYL.md jest wymaganiem użytkownika. Uwzględnij ją w decyzjach, etapach i kryteriach odbioru, a propozycje orkiestratora oddziel od słów użytkownika. Zaznacz styk z tłumem (ADR-0041) i planami dnia, bez rozszerzania ADR-0132 o symulację.

Autor ADR-u (dopisane 22.12): użytkownik zgodził się na próbę jednej protezy ręki w czterech poziomach zamożności. Trwa w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy (raport.md). Nie czekaj na nią: opisz ją jako zatwierdzony pierwszy krok, a jej wynik dopiszę osobno.

Wynik testu oka policzony przez orkiestratora (22.12): dwóch sędziów, 14 arkuszy każdy, 28 trafnych odpowiedzi na 28 (10 wad i 4 arkusze bez wady, bez fałszywych alarmów). Najmniejsze wykryte wady: oko przesunięte o 3 mm, ramię grubsze o 5 mm na promieniu. Cztery z tych wad mają pokrycie sylwetek 100 %, więc IoU ich nie widzi. Ograniczenia: sędziowie mieli wzorzec do porównania, jeden model, wady wstawione celowo. Bez wzorca trafność jest nieznana.

Autor ADR-u (dopisane 22.12): użytkownik zamówił próbę twarzy Seki w trzech wariantach (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/seki). Styl całej obsady jest pytaniem otwartym do jej wyniku; nie wpisuj go jako decyzji.

Modyfikacje, wersja 2 (22.12): skrypty /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/modyfikacje/v2, arkusze *-v2.png, raport z 10 regułami konstrukcji. Próba czterech poziomów: jeśli zaczęła od wersji 1, w etapie poprawek przenieś z v2 siłownik łokcia, dłoń z dwóch płyt, kolory cienia i pojedynczą szczelinę skorupy. Autor ADR-u: wersji 2 nikt niezależny nie ocenił; oceny 6, 6 i 3 na 10 dotyczą wersji 1.

## Dopisek 22.12 (projekt stroju Seki)
Użytkownik chce, żeby generator robił też stroje, ubrania z ekwipunku i modyfikacje (ADR-0132 „Stroje, ubrania z ekwipunku i modyfikacje” w worktree rejestr-1374). W raporcie stroju zapisz więc, które kroki dało się policzyć z wymiarów ciała, a które były ręczne, i jakie parametry miałaby karta ubrania.

## Dopisek 22.12: Seki ma 27 lat (decyzja użytkownika). Strój i postawa mają to pokazywać.
