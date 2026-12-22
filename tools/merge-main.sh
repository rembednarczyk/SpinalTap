#!/usr/bin/env bash
# Scala origin/main do bieżącej gałęzi i przelicza tablice mapy jednym poleceniem
# (refleksja 15.11, punkt 2: kilkanaście ręcznych scaleń z konfliktem w props.generated.ts).
#
#   pnpm merge:main [--push]
#
# Kroki:
#  1. git fetch origin main, git merge --no-edit origin/main;
#  2. konflikt tylko w plikach *.generated.ts i w kaflach mapy (packages/app/public/map, ADR-0114): bierze wersję main; konflikt w innym pliku:
#     przerywa scalanie (git merge --abort) i wypisuje pliki; potem zawsze przelicza tablice
#     (pnpm osm:build, pnpm map:bake:terrain, potem pnpm osm:props i pnpm map:bake do punktu stałego,
#     tools/bake-fixpoint.sh): tablice nie mają już odcisku wejść (ADR-0083, 16.11), a tylko przeliczenie mówi,
#     czy scalenie tekstowe dało to, co daje generator (map:bake: warstwa gry mapy miasta, ADR-0115 B3c5c3a, i teren);
#  3. pnpm hashes:check i test skanu glitchy (tools/glitch-scan/test/glitch-scan.test.ts);
#  4. commit scalenia z podsumowaniem; --push wypycha gałąź zwykłym git push.
# Ciężkie kroki idą przez tools/heavy.sh: dwa miejsca zamka na maszynę (docs/agenci-zasady.md).
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Scala origin/main do bieżącej gałęzi i przelicza tablice mapy jednym poleceniem.
Użycie: pnpm merge:main [--push]
Wejście: bieżąca gałąź robocza (nie main); konflikt tylko w *.generated.ts i kaflach mapy bierze wersję main,
  konflikt w innym pliku przerywa scalanie i wypisuje pliki.
Wyjście: tablice mapy przeliczone do punktu stałego (te same kroki co pnpm map:przelicz), hashes:check
  i test skanu glitchy, commit scalenia z podsumowaniem; --push wypycha gałąź. Ciężkie kroki przez heavy.sh.
Kody: 0 scalone, 1 krok padł (konflikt, przeliczenie, hashe, skan), 2 zły argument albo gałąź.
POMOC
  exit 0 ;;
esac

push=0
for a in "$@"; do
  case "$a" in
    --push) push=1 ;;
    *) echo "nieznany argument: $a" >&2; exit 2 ;;
  esac
done

branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$branch" = "HEAD" ] || [ "$branch" = "main" ]; then
  echo "merge:main: stań na gałęzi roboczej (teraz: $branch)" >&2
  exit 2
fi
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "merge:main: drzewo ma niezacommitowane zmiany" >&2
  exit 2
fi

heavy() { bash "$(git rev-parse --show-toplevel)/tools/heavy.sh" "$@"; }

# Scalenie bez konfliktu commituje się od razu, przed przeliczeniem i sprawdzeniami. Znacznik gałęzi w katalogu gita
# tego worktree zostaje, dopóki sprawdzenia nie przejdą: ponowienie po czerwonym skanie robi je jeszcze raz, zamiast
# odpowiedzieć „ma już origin/main” (G-1915).
pending=$(git rev-parse --git-path "merge-main/$branch")

git fetch -q origin main
if git merge-base --is-ancestor origin/main HEAD && [ ! -e "$pending" ]; then
  echo "merge:main: $branch ma już origin/main"
  exit 0
fi
mkdir -p "$(dirname "$pending")"

regen=0
if git merge-base --is-ancestor origin/main HEAD; then
  echo "merge:main: $branch ma już origin/main, ale poprzednie sprawdzenia nie przeszły: przeliczam i sprawdzam jeszcze raz"
elif ! said=$(git merge --no-edit -q origin/main 2>&1); then
  mapfile -t conflicts < <(git diff --name-only --diff-filter=U)
  # Scalenie padło bez konfliktu: git odmówił (np. nieśledzony plik, który main dodaje) i main nie wszedł (G-1908).
  if [ "${#conflicts[@]}" -eq 0 ]; then
    git rev-parse -q --verify MERGE_HEAD >/dev/null && git merge --abort
    echo "merge:main: git odmówił scalenia, main nie wszedł:" >&2
    printf '%s\n' "$said" >&2
    exit 1
  fi
  other=()
  for f in "${conflicts[@]}"; do
    case "$f" in
      # Tablica albo kafel mapy (ADR-0114 E1a): wersja main; usunięte na main (np. tablica zastąpiona
      # kaflami) znika też tu, zamiast zostać martwym plikiem po `git add`.
      *.generated.ts | packages/app/public/map/*.json) { git checkout --theirs -- "$f" 2>/dev/null && git add -- "$f"; } || git rm -q -- "$f"; regen=1 ;;
      *) other+=("$f") ;;
    esac
  done
  if [ "${#other[@]}" -gt 0 ]; then
    git merge --abort
    echo "merge:main: konflikty poza tablicami, rozwiąż ręcznie:" >&2
    printf '  %s\n' "${other[@]}" >&2
    exit 1
  fi
fi
: >"$pending"

# Tablice przeliczamy po każdym scaleniu, także bez konfliktu (ADR-0083): tekstowe scalenie dwóch
# zmian wejść albo tablic może dać wynik niezgodny z generatorem, a odcisku wejść, który by to
# pokazał bez przeliczania, tablice już nie mają (16.11). `regen`: konflikt w tablicach albo
# przeliczenie zmieniło scalone tekstowo tablice.
heavy pnpm -s osm:build >/dev/null
# Teren chunków pieczony z danych mapy (TERRAIN_BAKE, ADR-0115 B3c6d1e) przed osm:props, bo rekwizyty stawia ono na
# groundY, a groundY czyta tę tablicę. Wzorzec pieczenia nie czyta tablicy, którą pisze, więc wystarcza jeden przebieg.
heavy pnpm -s map:bake:terrain >/dev/null
# Potem osm:props i map:bake (warstwa gry mapy miasta pieczona ze scen nad treścią chunków, ADR-0115 B3c5c3a, i teren
# jeszcze raz) do punktu stałego: osm:props pisze place budów (construction.generated.ts), które teren wyrównuje, a na
# terenie stawia rekwizyty. Najwyżej dwie rundy, potem błąd z nazwą pliku (tools/bake-fixpoint.sh, Z8 kuratora k1617).
bash "$(git rev-parse --show-toplevel)/tools/bake-fixpoint.sh"
# Tablice z map:bake (city-map-game i metro-near, B3c5c3b; sylwetka zamku i teren pod wejściami metra, B3c6a; plan terenu
# symulacji w content/lublin i przewieszka pasów tłumu, B3c6d1; bloki scen, B3c6d1e krok 3): każda przepisana musi wejść
# do commitu.
baked=(packages/app/src/*.generated.ts packages/sim/src/content/scene-blocks.generated.ts packages/engine/src/renderer/mapcity/skyline-landmarks.generated.ts packages/sim/src/content/metro-ground.generated.ts packages/sim/src/content/crowd-reach.generated.ts packages/sim/src/content/off-tile-counts.generated.ts packages/sim/src/content/nav-ground.generated.ts packages/sim/src/content/actor-reach.generated.ts)
[ -z "$(git status --porcelain -- packages/sim/src/content/lublin packages/app/public/map "${baked[@]}")" ] || regen=1
git add -A packages/sim/src/content/lublin packages/app/public/map "${baked[@]}"

heavy pnpm -s hashes:check
heavy pnpm exec vitest run tools/glitch-scan/test/glitch-scan.test.ts --reporter=dot >/tmp/merge-main-scan.log 2>&1 || {
  echo "merge:main: skan glitchy czerwony po scaleniu, szczegóły w /tmp/merge-main-scan.log" >&2
  exit 1
}

if git rev-parse -q --verify MERGE_HEAD >/dev/null; then
  git commit -q --no-edit
elif [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  git commit -q -m "chore: tablice mapy przeliczone po scaleniu origin/main"
fi
rm -f -- "$pending"
main=$(git rev-parse --short origin/main)
echo "merge:main: $branch scalona z origin/main $main$([ "$regen" = 1 ] && echo ', tablice przeliczone'); hashes:check i skan zielone"
[ "$push" = 1 ] && git push -q origin "HEAD:$branch" && echo "merge:main: wypchnięte"
exit 0
