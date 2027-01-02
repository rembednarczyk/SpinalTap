# Zasady każdego zlecenia (orkiestrator Seki Senshi)

## Tempo od 28.12 (decyzja użytkownika; ma pierwszeństwo przed resztą tego pliku i briefem)
1. **Granica kontekstu 300 tys. tokenów.** Po każdym większym kroku (mniej więcej co 25 wywołań) sprawdź licznik: `python3 -I /tmp/claude-0/s/999399459739/scratchpad/kontekst-teraz.py <własne-niepowtarzalne-słowo>`. Gdy pisze „KONIEC CZĘŚCI”, commitujesz i kończysz raportem, którego pierwsza linia zaczyna się od `DALEJ:`. W raporcie do 3000 znaków: co zrobione (commity), co działa w tle i gdzie zapisze wynik, dokładna lista kroków do zrobienia, ustalenia, których nie widać w kodzie. Następny agent zaczyna od tego.
2. **Czekanie.** Jedno wywołanie `pnpm czekaj` do 240 s i ponowienie. Bez `sleep` w pętli po 5-10 minut i bez długich poleceń na pierwszym planie: bieg dłuższy niż 4 min idzie w tło z logiem. W tym czasie rób następny krok, który nie zależy od wyniku.
3. **Miejsca bez testu przed oddaniem.** Autor przechodzi po własnym diffie i dla każdego nowego warunku, argumentu wywołania i podłączenia ma test, który pada po jego zepsuciu. Robi to narzędzie `pnpm mutate --auto-linie` (jest na main od 29.12, użycie: S/mutacje-ci.md) i autor oddaje pracę dopiero bez przeżywających mutacji (albo z jednym zdaniem, czemu dana zmiana nic nie zmienia).
4. **Opis PR do ok. 1500 znaków**: co się zmienia dla gracza, dowód, czego nie sprawdzono. Liczba tylko prosto z wyniku narzędzia, z podaną ścieżką wyniku. Changelog bez liczb, których gracz nie zobaczy, i bez obietnic szerszych niż pomiar.
5. **Kontrola nie odrzuca za sam tekst.** Zdanie albo liczbę do poprawy oddaje jako gotową zamianę; poprawia orkiestrator.
6. **Zdjęcia.** Komplet do oceny i koszt klatki tylko przez GitHub (S/zdjecia-ci.md). Lokalnie najwyżej pojedyncze kadry i `pnpm podglad`. Obrazy oglądaj jako jeden arkusz do 1600 px szerokości, każdy raz.

- Tylko nowe commity: bez amend, reset, rebase, force-push, gołego `git stash`, `--no-verify`. Nie pushujesz.
- Commit po każdym kroku (kontener może się zrestartować). Conventional Commits po polsku, stopka:
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
- Bez identyfikatora modelu w repo. Scalenie main: `git fetch -q origin main && git merge origin/main -m "chore: scalenie origin/main do <gałąź>"` + stopka.
- `pnpm exec`, ciężkie polecenia przez /home/user/bin/seki-heavy. Bez `git add -A` w czasie bramki w tle.
- Czytasz deklaracje, nie całe pliki. Limitów testów nie podnosisz, testów nie luzujesz; nowy test najwyżej 50% swojego limitu.
- Złoty hash: nie zmieniasz sam; jeśli się zmienia, opisz przyczynę i proponowane wartości.
- **Od 31.12 (decyzja użytkownika): lokalnie tylko typy, lint i testy samej zmiany, resztę liczy CI na PR-ze.** Raz na końcu `pnpm gates --only typecheck,lint` i `vitest run` plików testów, które zmieniasz albo które importują zmienione pliki (gdy `pnpm gates --help` zna `--bez-ci`, wystarczy samo `pnpm gates`). Nie puszczasz pełnych testów powiązanych, code-health, hashy ani builda dla bramki, nawet gdy starszy tekst zlecenia o to prosi. Gdy zmiana rusza złote ślady, puść tylko te testy i podaj wartości. Jedno czekanie najwyżej 240 s. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
- Przebieg do ok. 100 tur, potem commit zielonej części i raport stanu.
- Raport do 2500 znaków, po polsku, bez myślników em: co zrobione (commity), dowód (pada bez zmiany, przechodzi z nią), bramki, czego nie sprawdzono.
- Bez danych użytkownika w zapytaniach zewnętrznych.

- Procesy (19.12, incydent G-1699): nie zabijaj procesów po wzorcu (`pkill -f`, `killall`); maszynę dzieli kilku agentów. Zatrzymuj tylko PID-y, które sam uruchomiłeś i zapisałeś.
- Progi (20.12, cztery NIE PRZYJĘTE jednej nocy): każdy próg, okno, limit i `min`/`max` w zmianie ma test z obu stron (wartość tuż poniżej i tuż powyżej) oraz w pliku mutacji dwie mutacje: próg w dół i w górę (np. ×0,5 i ×3), obie mają paść. Przypadek graniczny, w którym inna wielkość jest zerem (np. ruch równoległy), niczego nie pilnuje.
- Próg, którego wejście zmiana podmienia (inna wielkość, inna jednostka czasu, prędkość własna zamiast pozornej), liczy się jako próg w zmianie: testy z obu stron i dwie mutacje, także gdy sama stała się nie zmienia (G-1773, 20.12).
- Pracujesz tylko we własnym worktree i w scratchpadzie. Worktree rejestru (rejestr-1374) i worktree innych agentów są nietykalne; porównanie z inną gałęzią rób przez git show, git archive albo własny worktree w scratchpadzie (git worktree add <scratchpad>/<nazwa> <ref>), usunięty po pracy (20.12, triage G-1784).
- Autor przed oddaniem puszcza `pnpm mutate --auto-progi --base origin/main` (albo z własnym plikiem mutacji); mutacja, która przechodzi, to próg bez testu z jednej strony: dopisz test, zanim oddasz pracę (20.12, gdy narzędzie jest na main; do scalenia PR-a oszczędności tokenów ręcznie ×0,5 i ×3).
- Paczka (22.12, użytkownik): zlecenie naprawy obejmuje wszystkie zależne glitche (wspólna przyczyna, te same pliki albo jedna poprawka zmienia test przyjęcia drugiej). Osobny commit z testem na każdy glitch. Kolejny zależny glitch zgłoś z miejscem w kodzie, dołącza go orkiestrator.
- Typy: nigdy `pnpm typecheck` (startuje ok. 30 kompilatorów naraz, 22.12 obciążenie 86). W trakcie pracy `pnpm gates --only typecheck` albo `tsc --noEmit -p packages/<pakiet>`, zestaw z 31.12 raz na końcu.
- Bramki uruchamiaj z GATES_TSC_JOBS=2 (domyślnie 4 kompilatory po ok. 1 GB) i nigdy dwóch biegów bramek naraz.

## Kolejka ciężkich poleceń (24.12)
`/home/user/bin/seki-heavy` ma dwa miejsca dla wszystkich agentów i wpuszcza w kolejności zgłoszeń. Dlatego: jeden agent trzyma naraz najwyżej jedno miejsce; jedno polecenie trwa do ok. 15 minut (serię zdjęć dziel na paczki po kilka kadrów, każda osobnym wejściem do kolejki); zdjęcie kadru, który już masz na dysku z tej samej wersji, bierzesz z pliku. Wspólne kadry „dziś” z main odkładaj do S/pm/wspolne/<sha7 main>/ i sprawdzaj tam, zanim zrobisz własne.

**25.12, twardo:** jedna seria zdjęć z oceny obrazu trzymała miejsce 3 godziny, a build, hashe i mutacje trzech innych agentów czekały po 90 minut. Skrypt z pętlą po kadrach, wariantach albo porach dnia NIE wchodzi do kolejki jako jedno polecenie: `seki-heavy` stoi w środku pętli, przy każdym przebiegu przeglądarki, a przebieg ma najwyżej 6 kadrów i `timeout 900`. Ocena obrazu zaczyna od kadrów i dist autora, a własne robi tylko tam, gdzie czegoś brakuje albo coś budzi wątpliwość: najwyżej 12 kadrów na wersję. Mutacje dziel na pliki po ok. 10 minut.

## Nowy kontener (25.12, 22:18) i wspólne zdjęcia
Kontener wymieniono. Zostały gałęzie, briefy i kod wizji; kadry, arkusze, dist, dzienniki i narzędzia z S/pm sprzed 22:18 przepadły, więc ścieżki do nich w briefach są martwe. Na miejscu są:
- `S/wizja/shots/pelna-moc-{zdobienia,prog,dachy,mega}[-pion].png` (wizja) i `S/wizja/shot.mjs` do innych kadrów wizji (13 s na kadr, `--p kam=x,y,z,cx,cy,cz,fov,przes`);
- NAJPIERW: komplety kadrów i pomiary idą na maszyny GitHuba, instrukcja `S/zdjecia-ci.md`; poniższe tylko do pojedynczego podglądu;
- `S/pm/lib.mjs` (`KADRY`, `gra`, `kadr`) i `S/pm/zdj.mjs <dist> <katalog> "<parametry>" <godzina> <kadry> [kadry.json]`: gra z kamer wizji i z własnych;
- `S/pm/wspolne/f2a2439/dist`: zbudowany origin/main (z mrokiem), czyli „przed” dla każdego etapu Pełnej mocy; gotowe kadry w `S/pm/wspolne/f2a2439/{noc,dzien}`. Nie buduj go drugi raz.
- Autor po ostatnim commicie zostawia swój dist w `S/pm/<etap>/dist-po` i pisze jego sha w raporcie; oceniający używają go zamiast budować od nowa. Dist usuwa orkiestrator.
Commituj po każdym kroku: kopia gałęzi idzie na GitHub co godzinę, a reszta dysku nie.

W nowym kontenerze doinstaluj `python3 -m pip install scipy` (generator postaci); już jest od 22:46.

## Tryb pracy od 26.12 (decyzja użytkownika; dla prac rozpoczętych po 11:50 i dla lampionów)
1. **Najpierw obraz.** Etap „Obraz”: wersja, na którą można patrzeć obok wizji. Wystarcza, że gra się buduje, typy zmienionego pakietu przechodzą i testy plików, które ruszasz, są zielone. Bez mutacji, bez `pnpm gates`, bez nowych testów progów, bez opisu PR.
2. **Domknięcie raz**, dopiero po przyjęciu obrazu: testy progów z obu stron, plik mutacji, bramki, opis PR, ADR, dziennik zmian.
3. **Mutacje na GitHubie** (DZIAŁA od 26.12 12:25; polecenie i zasady: S/mutacje-ci.md, przeczytaj przed pierwszą listą; dotyczy też prac zaczętych wcześniej), nie na tej maszynie. Lokalnie najwyżej kilka, gdy szukasz przyczyny.
4. **Tylko to, co nowe.** W kolejnej rundzie puszczasz mutacje, których plik albo test zmienił się od ostatniego zielonego przebiegu. Weryfikator nie powtarza mutacji autora, robi własne na tym, czego autor nie objął.
5. **Kolejka jest wspólna**: jeden zestaw 6 kadrów na obejrzaną zmianę, bez zdjęć „na wszelki wypadek”; kadry „przed” robi się raz.
6. **Podgląd na żywo** do prób shadera w trakcie pracy: S/podglad-zywo.md (gra zostaje otwarta, poprawka w 2-3 s). Zanotuj w raporcie, ile razy go użyto i ile trwały próby.

## Farba jest pod znakiem zapytania (użytkownik, 26.12 ok. 16:40)
Użytkownikowi plamy farby na razie nie podobają się („pogarsza dla mnie miasto”); rozstrzygnie, gdy pełna moc będzie cała. Dlatego każdy etap P1d-2, P1c i P3a-3 działa też bez `farba` (ubytki, zacieki i światło nie mogą zależeć od WALL_PAINT ani pędzla), a arkusz dla użytkownika ma dwie wersje: z farbą i bez. Ocena obrazu dotyczy obu; ciemnych plam jak sadza na ścianach nie dokładamy.

## Zdjęcia do oceny: oba adresy (29.12)
Zmianę miasta pokazuj i oceniaj pod samym `?look=full` ORAZ pod `?look=full,elewacje`, a zmianę danych gry także bez parametru. Akwarium Neon Koi przeszło ocenę obrazu tylko z `elewacje`, a pod samym `full` było w pięciu miejscach zamiast w trzech.

## Przed oddaniem, zawsze (lekcja 02.01: trzy PR-y czerwone na tym samym)
`pnpm -s depcheck` oraz `vitest run tools/code-health/test/god-measures.test.ts tools/code-health/test/god-objects.test.ts` na ostatnim commicie. Nowy plik, który bierze typ z pliku, który go importuje, to już pętla importów: typ przenieś albo przyjmij sam kształt.
