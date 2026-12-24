Krzewy z bryłą dla ciał (G-1035, druga część) i stabilny test walki W-3 na poziomie 6.

**Wzorzec:** kolizja tylko dla ciał, czyli osobna, uproszczona bryła kolizyjna obok rysunku (collision proxy, jak w silnikach z osobną siatką kolizji). Ta sama tabela `BODY_PARTS` co przystanki, donice i siedziska (#1221). Krzew dostaje zwarty środek: promień 0,6 m i wysokość 1,1 m w skali krzewu 0,7–1,2 z wariantu. Liście wokół zostają miękkie. Miejsce mebli na mapie (`furnitureRadius`) się nie zmienia.

**Test korytarza S na poziomie 6.** Z bryłami krzewów pojedynczy przebieg (ziarno 77) dawał 3 zabicia i 0,58 zdrowia zamiast 2 i 0,37. Przyczyna ze śladu pozycji co sekundę:
- krzewy nie zamykają drogi drugiej fali;
- pierwsza różnica to 0,1 m wroga w hali w 3. sekundzie;
- raster nawigacji budowany jest w kawałkach z budżetem pracy, a jego szerokie okno ±96 m obejmuje pierścień żywopłotu 70 m na południe od hali; więcej brył oznacza budowę o krok dłuższą i chaotyczną rozbieżność walki.

Ziarna 75 i 76 dają z krzewami i bez nich ten sam wynik. Test bierze teraz medianę ziaren 75–77, tak jak test korytarza z zapisu startowego od #1026. Progi bez zmian; mediana z krzewami i bez to 2 zabicia i 0,37 zdrowia. Decyzja użytkownika z 30.11: bryły krzewów bez zmiany trudności W-3.

**Bramki lokalnie:** typecheck, lint, depcheck, `pnpm test:rerun sim app tools` OK.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
