#!/usr/bin/env bash
# Rekwizyty i tablice mapy do punktu stałego (warunek Z8 kuratora k1617, ADR-0115 B3c6d1e krok 2).
#
#   bash tools/bake-fixpoint.sh
#
# `pnpm osm:props` pisze place budów (construction.generated.ts), które teren wyrównuje, a `pnpm map:bake` piecze teren
# (terrain-bake.generated.ts), na którym osm:props stawia rekwizyty (groundY). Runda to osm:props, potem map:bake. Gdy
# runda zmieniła któryś z tych dwóch plików, idzie następna; po drugiej rundzie ze zmianą skrypt kończy się błędem
# z nazwą pliku, bo tablice się nie ustalają. Wzorzec: iteracja do punktu stałego z limitem rund, jak w systemach budowania
# z generowanymi zależnościami (latexmk powtarza przebieg, dopóki pliki .aux się zmieniają, najwyżej `max_repeat` razy;
# GNU Make zaczyna od nowa, gdy przebudował dołączony makefile). Różnica: dwie rundy i błąd zamiast cichego końca.
# Wołany z tools/merge-main.sh po osm:build i map:bake:terrain.
#
# BAKE_ROOT, BAKE_PROPS, BAKE_MAP: katalog i polecenia rundy (domyślnie katalog repo i oba polecenia przez tools/heavy.sh);
# test (tools/osm-import/test/table-inputs.test.ts) podstawia własne.
set -euo pipefail

root="${BAKE_ROOT:-$(git rev-parse --show-toplevel)}"
props="${BAKE_PROPS:-bash $root/tools/heavy.sh pnpm -s osm:props >/dev/null}"
bake="${BAKE_MAP:-bash $root/tools/heavy.sh pnpm -s map:bake >/dev/null}"
# Bloki scen (scene-blocks.generated.ts, B3c6d1e krok 3) też: map:bake liczy przewieszkę tłumu (crowd-reach) z bloków
# wczytanych przed przebiegiem, więc gdy przebieg przepisał bloki, następna runda przelicza przewieszkę z nowych.
# Cięcia barier (barrier-cuts.generated.ts, B3c6d1e krok 4) też: bariery gry czytają je z tablicy wczytanej przed
# przebiegiem, więc tablice z nich liczone (kafle czytane przez treść, CONTENT_REACH) przelicza następna runda.
watched=(packages/sim/src/content/lublin/construction.generated.ts packages/sim/src/content/lublin/terrain-bake.generated.ts packages/sim/src/content/scene-blocks.generated.ts packages/sim/src/content/lublin/barrier-cuts.generated.ts)
ROUNDS=2

digest() { for f in "${watched[@]}"; do if [ -f "$root/$f" ]; then sha1sum <"$root/$f"; else echo "-"; fi; done; }

for round in $(seq 1 "$ROUNDS"); do
  mapfile -t before < <(digest)
  (cd "$root" && eval "$props")
  (cd "$root" && eval "$bake")
  mapfile -t after < <(digest)
  changed=()
  for i in "${!watched[@]}"; do [ "${before[$i]}" = "${after[$i]}" ] || changed+=("${watched[$i]}"); done
  if [ "${#changed[@]}" -eq 0 ]; then
    echo "bake-fixpoint: tablice ustalone po rundzie $round"
    exit 0
  fi
  echo "bake-fixpoint: runda $round zmieniła ${changed[*]}"
done
echo "bake-fixpoint: po $ROUNDS rundach osm:props i map:bake nadal zmieniają ${changed[*]}; place budów i teren się nie ustalają" >&2
exit 1
