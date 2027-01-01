# ADR-0132 E8s, nowa Seki: ostatnie domknięcie przed kontrolą
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad), zlecenie całości S/brief-seki-wejscie.md (część B), kwestie Moriego S/seki-kwestie.md. W=/root/wzor-seki/wejscie. Worktree /home/user/SpinalTap/.claude/worktrees/seki-gra, gałąź feat/adr0132-e8s-seki. PR jest już otwarty i CI liczy pełny zestaw: wyniki weź z CI (`gh api repos/rembednarczyk/SpinalTap/commits/<sha>/check-runs?per_page=100`, logi `…/actions/jobs/<id>/logs`), nie powtarzaj go lokalnie. Obraz modelu jest przyjęty (8 rund i 3 oceny): nie zmieniaj twarzy, sylwetki, fryzury ani wszczepów.
Wzorów użytkownika (/root/wzor-seki/*.jpg, bielizna/) nie kopiuj do repo, worktree, S ani na GitHub.

## Punkt wyjścia
Raport poprzednika: pole `d` wyniku w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/tasks/wwmurhu68.output (część „DALEJ”). Uwagi ostatniej oceny: pole `o.wady` tamże.

## Zakres, w tej kolejności
1. **Limity testów.** Limitów nie wolno podnosić bez zgody użytkownika, a na gałęzi są podniesione wobec main (lista w S/pr-seki-wejscie.md). Dla każdego podniesionego limitu: przywróć wartość z main i puść test na dzisiejszym kodzie. Co przechodzi, zostaje z wartością z main. Co nie przechodzi, napraw kodem tak, jak chce użytkownik: „Ręce naturalnie, ubranie ustępuje”, czyli ustępuje materiał spodni i kurtki (`cloth-room.ts`, `garment-opening.ts`), a ręka zostaje tam, gdzie na main. Dotyczy to też `arm-close` „seki standing” (11,9° przy 11°). Dopiero gdy dwie próby nie pomogą, zostaw czerwony test i wpisz do raportu: nazwa, main, teraz, przyczyna, jak to widać na zdjęciu. Sam limitu nie podnoś. Limit, który dotyczy czegoś, czego już nie ma (kości spódnicy), może zniknąć razem z tym testem, z powodem w commicie.
2. `ustawienie.test.ts` (7 ruchów, do 19 przy limicie 3) i `wysokosci.test.ts` (wstawanie-powalony -1,12 przy -1): najpierw przyczyna. Nowe zapisy tylko wtedy, gdy różnica wynika z samych rąk i nowych proporcji, po obejrzeniu wstawania i przewrotu.
3. Pozostałe czerwone testy z CI na PR.
4. Mutacje: przebieg 53102814102 (S/seki-wejscie-mut3) albo `--po`; brakujący test „próg rysowania na kości 0,5 w dół”.
5. Nowy build, potem kadry: kamizelka w aucie (G-2311), siad na ławce obok main, wersja ktx2 (Seki ma być nowa także tam), dwóch gangerów Hebi przed i po, bieg z tyłu, kapsuła i lustro, telefon w ręku, początek nowej gry z Morim.
6. Kurtka Hebi: czarna krecha pod pachą w sprincie, kropki i okruchy przy połach, końcówka paska i ząbek spodni. Jeśli po jednej próbie zostają, wpisz je do raportu, nie ciągnij.
7. Migawki `e2e/models.spec`, `npr-perf`, `w3-cover`: wszystkie nowe obrazy weź z artefaktów CI (`e2e-reports-*`), obejrzyj każdy przed wpisaniem; lokalnie najwyżej jeden spec.
8. Koszt B7 (czas klatki, pamięć, trójkąty, wywołania: main i gałąź na przemian), krótki film w grze i jeden arkusz dla użytkownika „stara | nowa”: z przodu, z tyłu, twarz, kark, bieg, w kurtce Hebi, w kamizelce, w aucie. Pliki W/arkusz-gra.jpg i W/film-gra.mp4, bez wzorów.
9. Opis S/pr-seki-wejscie.md do 1500 znaków bez znaczników do wpisania, wiersz w ADR-0132, changelog.d.

Commity małe, bez pusha (push robi orkiestrator). Przerwij przed granicą kontekstu na gotowym commicie i napisz „DALEJ: …”.

## Wyniki CI dla 467aa61c6 (orkiestrator, 1.01 ok. 07:55)
12 z 17 zielone. Logi: S/seki-wejscie/ci1/. Padają tylko:
- `arm-close` „seki standing” 11,9° przy 11°; `ustawienie` 7 ruchów; `wysokosci` wstawanie-powalony -1,12 (wszystko znane, punkty 1 i 2);
- `tools/blender/test/character-card.test.ts`: karty postaci cytują kwestie, które ta zmiana przesunęła albo zmieniła (`chars/mori/karta.json`: m3-echo.ink:101 nowy tekst, :102 jest teraz w linii 103, i inne `linia`). Popraw cytaty i numery linii w kartach na dzisiejszy tekst; treści kwestii nie ruszaj;
- `test_the_housing_is_darker_than_lit_skin_by_12_to_15` widoczny w tym samym logu: sprawdź, czy to osobny błąd, czy komunikat testu z celowo zepsutą kartą;
- e2e `models.spec.ts:145` (Rynek z ludźmi, migawka): nowy obraz z artefaktu, obejrzeć przed wpisaniem. Pozostałe migawki przeszły.

## Zgoda użytkownika i CI drugiej wersji (orkiestrator, 1.01 ok. 10:40)
- Użytkownik ZGODZIŁ SIĘ na: `arm-limp` Seki, lewa dłoń 60,5 i 64,3 mm (wpisz granice 0,062 i 0,066 w `NEAR.seki.left[0..1]`, pozostałe bez zmian, powód w commicie: „zgoda użytkownika 1.01”), dłonie z karabinem do 8 cm dalej w `arm-flung`, oraz zmiany w `garment-assets`, `fpp-hands`, `model-textures`. Na żaden inny limit zgody nie ma.
- CI dla 1acb98695, czerwone poza `arm-limp`:
  - `god-measures`: `CharacterRig` ma 71 pól przy zapadce 70. Nowe pole dołącz do istniejącej grupy albo trzymaj w WeakMap obok; zapadki nie podnoś.
  - `cast-moves.test.ts` „mori, woken”: zmienił się ruch Moriego przy wstawaniu, choć zmiana dotyczy Seki. Najpierw przyczyna: wspólny kod (`arm-room`, `cloth-room`, `pose-room`) nie ma zmieniać Moriego bez powodu. Zapis na nowo tylko wtedy, gdy zmiana jest zamierzona i obejrzana.
- Miary, na które zgody NIE ma, a kontrola je znalazła: `hair-under` (hełm 0,871 zamiast 0,902), `model-holes` (limit 60 s), `model-start` (39 MiB zamiast 42), pomiar rąk po wgnieceniu ubrania i pomijanie przedramienia we własnym rękawie. Dla każdej napisz w raporcie jednym zdaniem, czy jest luźniejsza niż main i czy da się wrócić do wartości z main; wróć, gdzie się da. Limit czasu 60 s skróć podziałem testu.
