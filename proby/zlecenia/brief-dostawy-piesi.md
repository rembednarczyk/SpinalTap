# Auta dostawcze i ludzie na ulicach pieszych: G-2283, G-2285, G-2284, G-2288 (część po stronie ruchu)
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Baza origin/main. Treść glitchy: `awk "/^### G-2283 /{f=1;print;next} /^### /{f=0} f" docs/glitches.md` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt). Poprzednia praca: S/brief-dostawcze.md i #2226 (packages/sim/src/content/{van-line,van-room,traffic-net}.ts).

Dla każdego glitcha: najpierw test, który pada na main, osobny commit. Kolejność według ważności:
1. **G-2283 (S3), korek auta i przechodnia.** Powtórz pomiar z kontroli #2226: 18 przejazdów (Krakowskie, Jezuicka, Archidiakońska, ziarna 1-6), dziś 6 korków ponad 40 s. Zmierz też, ilu mieszkańców na stałych miejscach stoi na linii dostaw i gdzie. Kierunek: idący przechodzień po kilku sekundach schodzi autu z drogi w wolną stronę (bryły, krawędzie, inni ludzie), a stałe miejsca ludzi leżą poza linią dostaw. Gdy stałego miejsca nie da się przesunąć o najwyżej 1,5 m bez utraty sensu (ławka, lada, scena), omija je linia auta. Liczba ludzi na ulicach się nie zmienia, postaci z imieniem i miejsca zleceń zostają, gdzie są. Cel: 0 korków ponad 20 s w tych 18 przejazdach i żadnego uderzenia człowieka przez auto. Auto nadal czeka na stojącą Seki, jak dziś.
2. **G-2288 (S3), auto ruchu przy końcu Słowikowskiego (881,35; 631,87)** stoi na zawsze, gdy za nim stanie radiowóz. Poprawiasz wyłącznie stronę auta ruchu: ustal, na co czeka, i daj mu wyjście. PR #2230 z policją jest już w main: najpierw sprawdź, czy glitch nadal występuje. Plików policji nie ruszaj. Jeżeli przyczyna leży tylko w policji, opisz ją i zostaw glitch.
3. **G-2285 (S4), objazd stojącej Seki przez dostawę** czyta bryły ulicy (meble, słupki); `vanWay` ma dostać właściwy odcinek ulicy i test tego podłączenia.
4. **G-2284 (S4), auto dostawcze wygląda jak coupe.** `packages/sim/src/world/traffic.ts:74` losuje "van" albo "delivery"; sprawdź, który model rysuje silnik (`packages/engine/src/renderer/vehicle-models.ts`, `vehicle-variants.ts`) i co daje "van". Pokaż oba w podglądzie (`pnpm podglad`, jeden arkusz) i popraw przypisanie, bez budowy nowych modeli. Bryła w sim i rozmiar rysowanego auta mają się zgadzać. Jeżeli trzeba by nowego modelu, opisz to i zostaw glitch.

**Koszt:** krok symulacji nie drożeje mierzalnie (pomiar przeplatany przed i po), bez szukania ścieżki co krok dla każdego przechodnia.
**Złote ślady:** zmienią się ślady ruchu, a może i `determinism`. Nie wpisujesz ich; podaj listę, przyczynę i wartości w S/dostawy-piesi/slady.txt.
**Kolizje:** otwarte gałęzie: schody3, PR #2231 (sim: content/lublin/*stairs, step-*, terrain*; tools/osm-import, glitch-scan; złote ślady ruchu i policji), graffiti (core/world/decals, mapcity/decal-*, kafle map/*.json), seki-gra (blender, kamizelka), cieniowanie (npr/toon-*). Nie ruszaj tych plików.
**Opis PR** do S/pr-dostawy-piesi.md (ok. 1500 znaków), wpis w changelog.d/, mutacje docs/mutacje/dostawy-piesi.json z `--auto-linie`.

## Stan na 31.12, 07:20
Praca wstrzymana na rzecz Seki po kilku minutach. W worktree dostawy jest niezacommitowany pomiar packages/sim/test/zz-dostawy-korki.test.ts, a jego wynik na main w S/dostawy-piesi/przed.txt. Zacznij od nich; plik zz-* zamień na docelowy test.

## Wznowienie 31.12, 13:30
Main jest scalony do gałęzi. Pomiar przed.txt powtórz na nowym main (doszły #2230 i #2232). W przed.txt „RAZEM” podaje 5 korków po 20 s z idącym przechodniem, bo pomiar kończy przejazd na 20 s; w kontroli #2226 było 6 ponad 40 s. Wszystkie korki są na Krakowskim i wszystkie z idącym, żaden ze stojącym: zacznij od nich, a stałe miejsca przesuwaj tylko tam, gdzie pomiar pokaże potrzebę. Zmiana lokalna i mała; żadnych nowych systemów.
