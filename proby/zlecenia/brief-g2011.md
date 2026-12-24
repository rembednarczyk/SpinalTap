# G-2011: dłoń i przedramię przechodzą przez ubranie w chodzie i biegu
Przeczytaj /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md i wpis G-2011 (python3 -I tools/rejestry/rej.py show G-2011 w /home/user/SpinalTap/.claude/worktrees/rejestr-1374). Baza: origin/main po scaleniu #2027 i #2028. Obraz błędu: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e0-obsada/przed-po-ruch.png (Hina, chód z przodu).
Cel: w całym cyklu chodu, truchtu i biegu dłoń, palce i przedramię nie wchodzą w ciało ani ubranie, u każdej postaci z manifestu (też dzieci) i przy każdej figurze; ruch dalej wygląda naturalnie, bez szeroko rozstawionych rąk.
1. Pomiar: pnpm podglad:postac podaje przenikanie (raport.json). Tabela dziś: plik × klip × mm, z fazą. Ustal przyczynę: klip Mixamo z innym rozstawem ramion, brak poprawki na szerokość bioder i spódnicy, faza zamachu.
2. Poprawka w jednym miejscu dla wszystkich klipów ruchu (np. odwiedzenie ramienia i skręt przedramienia liczone z szerokości bioder i ubrania figury, raz przy budowie figury), bez pracy na klatkę ponad dzisiejszą. Bez zmiany symulacji i złotego hasha.
3. Test najpierw pada: próg przenikania dłoni 0 mm w spódnicę i spodnie, przedramię najwyżej 5 mm, na wszystkich 7 plikach; drugi próg pilnuje naturalności (odstęp dłoni od biodra najwyżej X, X uzasadnij). Mutacje w obie strony.
4. Sprawdź broń w dłoniach, telefon, torby i plecak, trzymanie za ręce, siad, FPP, tłum z daleka (crowd-pose).
5. Arkusz przed i po: Hina, Hana, Seki, civilian, ganger, kaito; chód i bieg, przód, bok, tył. Obejrzyj go. Changelog, plik mutacji, opis PR w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-g2011.md.
Bez pusha. Nie kończ, dopóki każda bramka nie da wyniku: VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates. Najwyżej jeden spec e2e. Raport do 1500 znaków.
Kolizje: E8s i strój Seki (gen22, poza repo), 0125 4b2b (melee-poses, move-clips).

## Dopisek z weryfikacji #2028
Przy okazji dodaj test linii `rig.roll = null` w `character-views.ts` (ok. 379): dziś jej usunięcia nie łapie żaden test.

## Dopisek 22.12, 22:10: gotowa próba dla nowej Seki
`gen22/stroj/spodnie-2/ramiona_po.diff` w scratchpadzie orkiestratora: pole `armsOut` w manifeście modeli, wisząca ręka odchyla się co najmniej o podany kąt, bez zmian przy broni, gardzie i chwycie. Przy 12° dłoń nowej Seki wchodzi 0 mm w staniu, chodzie i biegu (raport.md obok). Potraktuj ją jako punkt wyjścia i sprawdź, czy kąt da się policzyć z figury zamiast wpisywać ręcznie. Niesprawdzone tam: cutsceny, drabina, trzymanie rzeczy innych niż broń.

## Aktualizacja 24.12
- Gałąź fix/g2011-dlonie, worktree /home/user/SpinalTap/.claude/worktrees/dlonie od świeżego origin/main; najpierw pnpm install --offline --frozen-lockfile. Pierwsza linia opisu PR: „Naprawia: G-2011”, bez nagłówka z tytułem.
- Od czasu briefu weszły #2061 (sprężyny), #2065 (cień), #2069 (buty na ziemi); pomiary „przed” zrób na nowo.
- Zmiana pozy rusza migawki rynek-* w e2e/models.spec.ts („the Rynek with its people”): sprawdź je i odśwież w osobnym commicie, po obejrzeniu, tylko gdy różnica pochodzi z ruchu rąk.
- Koszt: pozowanie postaci najwyżej +2% w Node, mediana z par.
- Dowód: pnpm dowod; mutacje docs/mutacje/g2011-dlonie.json.
- Arkusze: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/g2011/.
- Kolizje w toku: tools/blender/garments (gen-ubrania), światło i paleta (mrok), drony i auta (odch-drony). Nie ruszaj ich plików. G-2070–G-2083 to osobna paczka: nie naprawiaj, ale nie pogarszaj.
