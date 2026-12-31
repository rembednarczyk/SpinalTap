# Auta dostawcze, które stają na dobre albo zatrzymują ludzi: G-2305, G-2307, G-2306
Zasady: S/brief-rules.md (od „Tempo od 28.12”), umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Treść glitchy: `awk "/^### G-2305 /{f=1;print;next} /^### /{f=0} f" docs/glitches.md` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Worktree /home/user/SpinalTap/.claude/worktrees/dostawy, gałąź fix/dostawy-postoje od origin/main. Najpierw `pnpm install --offline --frozen-lockfile`. Praca LEKKA: sama symulacja, bez przeglądarki.

## Stan
Poprzednio: #2226 (linie przejazdu) i #2239 (ludzie schodzą autu z drogi): S/brief-dostawy-piesi.md, S/pr-dostawy2-body.md, pomiary S/dostawy-piesi/. Kod: `packages/sim/src/content/{van-line,van-room,traffic-net}.ts`, `van-way.ts` (`makeWayForVan`).

## Kolejność (osobny test, który pada na main, i osobny commit na glitch)
1. Jeden skrypt pomiaru, wynik S/dostawy-postoje/przed.json, ten sam mierzy „po”: wszystkie linie dostaw we wszystkich ulicach pieszych, ziarna 1-12, każdy postój auta ponad 20 s z przyczyną (wróg, przechodzień, bryła, Seki, inne auto) i każdy postój człowieka przy aucie ponad 20 s.
2. **G-2305 (S3):** dostawa na Grodzkiej d/0 staje na dobre na s 114 przed `hebi-grodzka-bridge-2` (651,2; 69,3), ziarna 1, 2, 11, 12. To wróg na stałym miejscu. Kolejność rozwiązań: linia auta omija miejsce, jeśli jest przejazd z odstępem 0,25 m; jeśli nie ma, miejsce wroga przesuwa się najwyżej o 1,5 m bez zmiany sensu posterunku (widok na most, skład grupy, trudność); jeśli i to nie, dostawa kończy się wcześniej. Sprawdź wszystkie stałe miejsca ludzi i wrogów na liniach dostaw, nie tylko to jedno.
3. **G-2307 (S4):** przechodzień wciśnięty między nos auta a bryłę. Kierunek ze wpisu: kto chwilę nie rusza z miejsca, idzie do przodu przed auto. Auto nikogo nie dotyka.
4. **G-2306 (S4):** gdy Seki stoi przed autem kilka minut, przy aucie zastyga do 5 przechodniów. Mają je ominąć albo pójść inną drogą. Auto nadal czeka na Seki.

## Warunki przyjęcia
- 0 postojów auta ponad 20 s z innego powodu niż Seki; zero dotknięć człowieka przez auto.
- Liczba ludzi, zlecenia, zachowanie i siła wrogów bez zmian; żadna dostawa udana dziś nie przestaje dojeżdżać.
- Bez nowych systemów i bez szukania ścieżki co krok dla każdego przechodnia; koszt kroku bez mierzalnego wzrostu (pomiar przeplatany).
- Złote ślady (`determinism`, `traffic-golden`, `police-unit-golden`): nie wpisujesz ich, podajesz listę, wartości i przyczynę w S/dostawy-postoje/slady.txt.
- Mutacje docs/mutacje/dostawy-postoje.json z `--auto-linie --base origin/main` (S/mutacje-ci.md).

## Kolizje
#2247 (przyjęty, zaraz w main): `systems/ai/straight-walk.ts`, `content/scene-blocks*.ts`. #2244: `world/police-*`, `systems/police-*`. #2246: kafle map/*.json, tools/osm-import/src/{props-decals,graffiti-*}. Nie ruszaj tych plików. Rejestru nie edytujesz.

**Oddaj:** opis PR S/pr-dostawy-postoje.md (ok. 1500 znaków, linia „Naprawia: G-…” na końcu), wpis w changelog.d/, raport do 1500 znaków.

## Wznowienie 31.12, 23:45
Poprzedni przebieg zatrzymałem po ok. 10 minutach (miejsce dla Seki). W worktree zostały jego nieśledzone pomiary `packages/sim/test/zz-*.ts`: przejrzyj, weź co się przyda, i usuń przed oddaniem. Gałąź stoi na main z #2247, więc `straight-walk.ts` i `scene-blocks*.ts` możesz czytać jako stan docelowy.
