# Paczka nóg po G-2057: G-2070, G-2071, G-2072, G-2073, G-2074, G-2075, G-2076, G-2077, G-2081, G-2083 (do oceny: G-2080, G-2082)
Zasady: S/brief-rules.md, gdzie S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad. Wpisy: `python3 -I tools/rejestry/rej.py show G-NNNN` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt, rejestru nie edytuj).
Worktree: /home/user/SpinalTap/.claude/worktrees/nogi, gałąź fix/nogi-na-ziemi, załóż z origin/main po scaleniu paczki rąk (PR z fix/rece-w-ciele). Gdy jej jeszcze nie ma w main, załóż z tej gałęzi i scal origin/main przed bramkami. Najpierw `pnpm install --offline --frozen-lockfile`.
Poprzednia paczka: S/pr-stopy.md, S/brief-stopy.md. Gotowe przyrządy do pomiaru na wierzchołkach butów: S/v3-stopy-*.{sh,py,json} (skopiuj, oryginałów nie zmieniaj). Kod: packages/engine/src/renderer/clips, ground.ts, character-poses.ts, character-animation.ts, melee-poses.ts, activity-poses.ts.

## Cel
But stoi na ziemi, gdy postać na nim stoi, a noga i głowa nie przeskakują. Osobny commit i test na każdy glitch, najpierw test, który pada. Każdą liczbę z rejestru zmierz najpierw sam na bazie: wpisy pochodzą sprzed G-2011 i paczki rąk.
1. **G-2070 (najważniejsze, widać w każdym biegu):** zatrzymanie z biegu i ruszenie do sprintu bez skoku kostki i nadgarstka. Granica 15 cm na klatkę przy 60 kl./s, jak w naszych testach płynności. Wzorzec: `easeFromHere` z zaczepki osiłka (4b2b2). Postać nie może przy tym ślizgać się stopą po ziemi.
2. **G-2077** chód: but, na którym postać stoi, najwyżej 2 cm nad ziemią i 2 cm w niej, także na schodach i pochyłości. Tylny but w klęku z karabinem tak samo.
3. **G-2073** palenie, telefon, rozmowa, picie, sprzedaż: jak w pkt 2.
4. **G-2074** i **G-2075** strzelec i ranny za niską osłoną: głowa i stopa bez skoku ponad 15 cm na klatkę. Samo trafienie dalej ma być czytelne.
5. **G-2072** stanie i wstawanie z pałką: jak w pkt 2.
6. **G-2071** cios pięścią i kopnięcie: ustal, czy to błąd przejścia, czy szybkość ciosu. Sam cios może być szybszy niż granica; wejście w cios i powrót nie. Czas i zasięg ciosu w symulacji bez zmian. Osiłek w skanerze: gest trwa tyle, ile postój, o ile obraz może wziąć zwolniony czas z istniejącego stanu; gdy wymaga to nowego portu, opisz i zostaw.
7. **G-2076** chwyt i pobudka: `looseToes` jak w innych pozach.
8. **G-2081** goleń Kaito w klęku z karabinem.
9. **G-2083** koszt klęku najwyżej +2% względem stanu sprzed paczki G-2057 oraz trzy wymienione tam luki w testach.
Do oceny, bez obowiązku naprawy: **G-2080** (kostka 61 stopni) i **G-2082** (kolano wysokiego Kaito). Podaj obraz z 3 m i jedno zdanie, czy razi; gdy nie razi, zaproponuj zamknięcie z powodem.

## Warunki
- Symulacja, hashe, zapis, zasięgi ciosów i wysokość oczu bez zmian. Dłonie i ramiona z G-2011 i paczki rąk nie wchodzą głębiej w ciało (te same przyrządy, te same liczby).
- Koszt pozowania najwyżej +2% (mediana z par, w Node).
- Progi w obie strony (but w ziemi i nad ziemią), lewa i prawa noga osobno, osiem postaci obsady i Seki, 30 i 60 kl./s. Mutacje: docs/mutacje/nogi-na-ziemi.json. Poprzednie kontrole kilka razy znalazły próg pilnowany tylko z jednej strony albo dla jednej nogi: sprawdź to sam przed oddaniem.
- Arkusz przed i po w S/pm/nogi/ z 3 m i z boku na wysokości butów: chód, palenie, telefon, klęk, pałka, chwyt; zatrzymanie z biegu jako pasek ośmiu kolejnych klatek. Obejrzyj go.
- Migawki z e2e/models.spec.ts odśwież w osobnym commicie po obejrzeniu, tylko gdy różnica pochodzi z nóg. Lokalnie najwyżej ten jeden spec.
- Changelog: jedna albo dwie linie dla gracza. Opis PR: S/pr-nogi.md, pierwsza linia „Naprawia: ” z numerami zamkniętych glitchy, bez linii z tytułem; stopka jak w S/pr-g2011.md.

## Kolizje
Nie ruszaj plików mroku, farby, nadbudów (packages/engine/src/npr, renderer/mapcity), tools/blender ani packages/sim. Ręce należą do paczki rąk: nie zmieniaj ich wartości.

Dopisek 26.12: przejście ze sprintu do biegu (łokieć 60→17→60 stopni, nadgarstek 366-524 mm w klatce) należy do punktu 1; próbna łatka /tmp/claude-0/s/999399459739/scratchpad/v4-sprint-bieg.patch.
