# Tańsze okna w shaderze elewacji, ten sam obraz (docs/plany/odchudzanie-miasta.md, „Do ujęcia po nowych oknach”)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/okna, gałąź perf/tansze-okna od origin/main (9ee5f2579), zależności zainstalowane. Praca LEKKA: shader i testy na procesorze; zdjęcia tylko na GitHubie (`docs/agenci-kroki/zdjecia.md`, polecenie z --ci z drzewa narzedzie po Twoim commicie; push gałęzi `proby/tansze-okna` tylko do zdjęć wolno, do main ani PR nie).

## Stan
#2236 (opis S/pr-fokna.md) dołożył okna i wydłużył klatkę bez karty o 6,3–12,5 % na `low`, 5,7 % na `high` w `prog`. Operacji na piksel frontu przybyło 2,8 % na parterze i 3,6 % na piętrach. Kod: `packages/engine/src/npr/{toon-city,lit-homes,toon-panes,shop-fronts,toon-rooms,door-panes}.ts`. Licznik operacji shadera na procesorze powstał przy #2236: szukaj w S/pm/fokna i `packages/engine/test/glsl-*.ts`; jeśli go nie ma, zrób mały w teście.

## Kolejność, osobny commit na punkt
1. Pomiar przed: operacje na piksel parteru, piętra (w oknie i na ścianie poza nim) dla `low`, `high`, z `look=full,elewacje`, z samym `look=full` i bez `look`. Zapis S/tansze-okna/przed.json.
2. `facadeGlass`: los zapalonych okien (`LIT_HOMES_GLSL`), szare szkło i szprosy tylko dla pikseli w oknie. Uwaga na pochodne (`fwidth`, `dFdx`) i próbki tekstur z mipmapą w gałęzi zależnej od piksela: policz je przed gałęzią, inaczej na krawędzi wyjdą szwy, których SwiftShader nie pokaże, a karta tak.
3. Los witryny raz na piksel zamiast do pięciu razy.
4. Dwa nowe wpisy `LIGHTS` pod `NEON` albo `WORN`, żeby bez `look` nie kosztowały nic.
5. Jeśli pomiar wskaże inne miejsce liczone dla ściany na darmo, wolno je dołożyć, gdy obraz zostaje ten sam.

## Warunki przyjęcia
- Obraz bez zmian: test na procesorze na gęstej siatce pikseli frontów (przed i po, różnica 0 albo sam szum ostatniej cyfry), a zdjęcia na GitHubie `nadbudowy-2077` i sześć kadrów wzorcowej ulicy (S/fragment/lista.json) z 0 różnych pikseli przy `weather=clear&crowd=off&traffic=off&models=off`.
- Mniej operacji na piksel piętra na ścianie poza oknem; w oknie nie więcej. Podaj tabelę przed i po.
- Żaden wariant shadera nie rośnie i nie przybywa próbek tekstur.
- Test, który pilnuje, że los nie jest liczony poza oknem (licznik operacji albo liczba wywołań), z limitem czasu do 10 s na CI.
- Mutacje docs/mutacje/tansze-okna.json z `--auto-linie --base origin/main` (S/mutacje-ci.md).

## Kolizje
Otwarte gałęzie: gladkie i wiatr (engine/mapcity drzewa, npr/leaf-*, toon-shader-vertex, toon-material*), graffiti (core/world/decals, mapcity/decal-*), cien2 (npr/toon-shader, toon-shader-light, sheet-tones). Nie ruszaj tych plików. Rejestru nie edytujesz.

**Oddaj:** opis PR S/pr-tansze-okna.md (do 1500 znaków, tabela przed i po), wpis w changelog.d (perf), raport do 1500 znaków. Czego nie da się zmierzyć bez karty graficznej, napisz wprost.
