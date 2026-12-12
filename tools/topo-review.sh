#!/usr/bin/env bash
# Pakiet do przeglądu kuratora topografii jednym poleceniem (backlog „Usprawnienia procesu” 15.11:
# każdy przegląd powtarzał ręcznie te same kroki).
#
#   pnpm topo:review [--base REF] [--out DIR] [--no-hashes]
#
# Uruchom w worktree gałęzi zmiany. Zbiera porównanie z bazą (domyślnie merge-base z origin/main):
#  1. zmienione pliki mapy (import, treść lublin, sceny, mapcity, dane, ortofoto);
#  2. pnpm orto:diff BASE HEAD (nawierzchnia, teren, pokłady) + JSON;
#  3. pnpm scan:diff BASE . (klucze skanu, które doszły i odeszły);
#  4. pnpm hashes:check (złote hashe), chyba że --no-hashes;
# i pisze DIR/topo-review.md z listą kontrolną kuratora. Nic nie zmienia w repo.
# Ciężkie kroki idą przez tools/heavy.sh (docs/agenci-zasady.md); wywołane spod seki-heavy biegną od razu.
set -uo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Pakiet do przeglądu kuratora topografii: porównanie gałęzi z bazą jednym poleceniem, nic nie zmienia w repo.
Użycie: pnpm topo:review [--base REF] [--out DIR] [--no-hashes]
Wejście: worktree gałęzi zmiany; baza domyślnie merge-base z origin/main.
Wyjście: DIR/topo-review.md: zmienione pliki mapy, orto:diff BASE HEAD (z JSON), scan:diff BASE .,
  hashes:check (bez --no-hashes) i lista kontrolna kuratora. Ciężkie kroki przez heavy.sh.
Kody: 0 pakiet zapisany, 2 zły argument.
POMOC
  exit 0 ;;
esac

base=""
out=""
hashes=1
while [ $# -gt 0 ]; do
  case "$1" in
    --base) base="$2"; shift 2 ;;
    --out) out="$2"; shift 2 ;;
    --no-hashes) hashes=0; shift ;;
    *) echo "topo:review: nieznany argument: $1" >&2; exit 2 ;;
  esac
done

git fetch -q origin main 2>/dev/null || true
[ -n "$base" ] || base=$(git merge-base HEAD origin/main)
branch=$(git rev-parse --abbrev-ref HEAD)
head=$(git rev-parse --short HEAD)
[ -n "$out" ] || out="${TMPDIR:-/tmp}/topo-review-${branch//\//-}-$head"
mkdir -p "$out"
heavy() { bash "$(git rev-parse --show-toplevel)/tools/heavy.sh" "$@"; }

map_re='^(tools/osm-import/|packages/app/public/map/|tools/orto/|tools/gugik/|data/|packages/sim/src/content/lublin/|packages/engine/src/renderer/mapcity/|packages/sim/src/content/.*(scene|site)|packages/sim/src/content/district-|packages/sim/src/content/schedules\.ts|packages/sim/src/content/(world-barriers|barrier-room|parked-cars|katedralny-lights)\.ts|tools/glitch-scan/test/baseline/)'
# The game's scenes on the map whose files name neither a scene nor a site (k1419): the rooms' and places' detail, Neon
# Koi's yard, W-3, Alchemia, the metro's pavilions, the furniture and the festoons, the traffic's and the crowd's lanes.
map_re="$map_re|^packages/sim/src/content/(.*-detail|koi-back|tessen-w3/|alchemia/|metro|activity-spots|street-props|.*festoons|ck-stage|capsule-room|kanal-underground|lamps-on-walls|lamp-hosts|world-map|remembrance|fara-holo|traffic|crowd)"
# The ground's own pieces the map's import and scenes shape (B3b3b2c): cleared lots, pavements, bays, kept ways, parking,
# the castle's hill and the interiors' areas.
map_re="$map_re|^packages/sim/src/content/(cleared-buildings|sidewalks|kerb-bays|aisle-bays|kept-ways|parked-|castle-|interior-areas)"
# The simulation's ground and its streamed level graph, the interiors' floors and the rooms dressed by the generator (k1442).
map_re="$map_re|^packages/sim/src/world/(ground|streaming)\.ts|^packages/sim/src/content/(interior-floors|room-dressing-)"
git diff --name-only "$base"...HEAD > "$out/changed-all.txt"
grep -E "$map_re" "$out/changed-all.txt" > "$out/changed-map.txt" || true
if [ -s "$out/changed-map.txt" ]; then
  xargs -a "$out/changed-map.txt" git diff --stat "$base"...HEAD -- > "$out/changed-map-stat.txt"
else
  echo "(brak zmian w plikach mapy)" > "$out/changed-map-stat.txt"
fi

echo "topo:review: orto:diff $base..HEAD"
heavy pnpm -s orto:diff "$base" HEAD --out "$out/orto.json" > "$out/orto.txt" 2>&1
orto_rc=$?
echo "topo:review: scan:diff"
pnpm -s scan:diff "$base" . > "$out/scan.txt" 2>&1
scan_rc=$?
hash_rc="pominięte"
if [ "$hashes" = 1 ]; then
  echo "topo:review: hashes:check"
  heavy pnpm -s hashes:check > "$out/hashes.txt" 2>&1
  hash_rc=$?
fi

section() { echo; echo "## $1"; echo; echo '```'; head -c 6000 "$2" 2>/dev/null; echo; echo '```'; }
{
  echo "# Pakiet przeglądu topografii: $branch @ $head"
  echo
  echo "Baza: \`$(git rev-parse --short "$base")\`. Pliki mapy zmienione: $(wc -l < "$out/changed-map.txt") z $(wc -l < "$out/changed-all.txt"). Kody wyjścia: orto:diff $orto_rc, scan:diff $scan_rc, hashes:check $hash_rc."
  section "Zmienione pliki mapy" "$out/changed-map-stat.txt"
  section "orto:diff (pełny wynik: orto.json)" "$out/orto.txt"
  section "scan:diff (klucze, które doszły i odeszły)" "$out/scan.txt"
  [ "$hashes" = 1 ] && section "hashes:check" "$out/hashes.txt"
  cat <<'EOF'

## Lista kontrolna kuratora (CLAUDE.md, „Topografia Lublina”)
- [ ] Każde nowe odstępstwo od OSM, NMT i ortofoto jest celowe z powodem (wpis T) albo zgłoszone jako glitch.
- [ ] Nowe klucze skanu: każdy wyjaśniony (prawdziwa usterka do poprawy albo fałszywy alarm z uzasadnieniem w commicie).
- [ ] Zmienione złote hashe: zmiana świadoma i opisana w commicie.
- [ ] Miejsca z największą zmianą w orto:diff obejrzane na ortofoto (nakładka) i na zrzucie z gry z modelami.
- [ ] Zabytki i osie widokowe bez nowych przesłon.
- [ ] Werdykt: ZGODNE / ODSTĘPSTWO CELOWE (wpis T) / ODSTĘPSTWO NIEZAMIERZONE (lista poprawek: miejsce, oczekiwana wartość, źródło), gotowe polecenia `rej.py`.
EOF
} > "$out/topo-review.md"
echo "topo:review: $out/topo-review.md"
