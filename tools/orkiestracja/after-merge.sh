#!/usr/bin/env bash
# Wszystko po zielonym CI i werdykcie weryfikatora jednym poleceniem (ADR-0122, zmiana 17.12, P24), dla orkiestratora.
# Działa w repo bieżącego katalogu (checkout orkiestratora).
#
#   tools/orkiestracja/after-merge.sh [--dry-run] [--refresh] [--registry <worktree rejestru>] [--map <plik>]...
#     [--stopka <plik>] [--stan <plik>] [--no-auto-g] [--board] [--out <katalog>] <PR> [<worktree agenta>...] [G-NNN...]
#
# Kroki (zmiana 19.12: auto-G, kilka map, dziennik nocy, tablica):
#  0. bez podanych G-NNN, z --registry i bez --no-auto-g: G-NNN z tytułu PR-a i z jego opisu do pierwszego
#     nagłówka „## ” (jak refresh-board.py), tylko te, które mają wpis „### G-NNN” w <registry>/docs/glitches.md;
#  1. `merge-pr.sh <PR> <worktree...>`; jego kod błędu kończy skrypt;
#  2. każda mapa (--map, kilka razy) traci linię `<PR>|…` scalonego PR-a;
#  3. G-NNN: w worktree rejestru `rej.py g-archive G-NNN <PR>` dla każdego, potem `registry-commit.sh`
#     („docs(rejestr): archiwum G-… po #<PR>”, --stan przekazany dalej);
#  4. z --registry, gdy jest <registry>/tools/orkiestracja/night.sh i `night.sh --status` mówi „night: włączony”:
#     `night.sh --log "Scalone #<PR> (G-…)"`; pominięcie (brak skryptu, tryb wyłączony) to jedna linia na stderr;
#  5. pliki scalonego PR-a (`gh api …/pulls/<PR>/files`, strony po 100): gdy któryś leży w packages/, otwarte
#     PR-y z map (linie `PR|worktree|plik-opisu.md`; worktree względem <główny worktree>/.claude/worktrees,
#     opis względem katalogu mapy) dostają main: bez --refresh lista gotowych komend `pnpm handoff`,
#     z --refresh `handoff.sh` dla każdego i jego linia wyniku;
#  6. --board: `python3 -I <registry>/tools/orkiestracja/refresh-board.py plan` (cwd = registry); batche zapisów
#     idą do plików board-batch-<i>.json w --out albo w katalogu stanu tablicy (BOARD_STATE, /root/.claude/tablica).
# Wynik (stdout): do 10 linii. --dry-run przekazuje --dry-run do merge-pr; mapy, rejestr i noc tylko opisuje,
# a tablicę liczy na kopii stanu w katalogu tymczasowym. Przy błędzie na stderr linia „zostało: <kroki>”.
# Kody: kody merge-pr (2, 3, 4, 6), 2 zły argument, 6 API GitHuba, 7 krok rejestru, 8 któryś handoff przy --refresh,
# 9 noc albo tablica.
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Po weryfikacji: scalenie PR-a, archiwum jego glitchy, dziennik nocy, mapy, odświeżenie main i tablica (ADR-0122 P24).
Użycie: pnpm after-merge [--dry-run] [--refresh] [--registry <worktree>] [--map <plik>]... [--stopka <plik>]
  [--stan <plik>] [--no-auto-g] [--board] [--out <katalog>] <PR> [<worktree agenta>...] [G-NNN...]
Wejście: jak merge-pr; G-NNN (bez nich, z --registry: G z tytułu i opisu PR-a do pierwszego „## ”, obecne
  w docs/glitches.md rejestru; --no-auto-g wyłącza) wymaga stopki (--stopka albo ORKIESTRACJA_STOPKA);
  --map (można kilka): linie „PR|worktree|plik-opisu.md” otwartych PR-ów, scalony PR znika z każdej mapy.
Wyjście: do 10 linii: wynik merge-pr, linia rejestru („<sha> G-<n>”), wpis nocy (night.sh, gdy tryb włączony),
  przy packages/ PR-y z map z komendą „pnpm handoff …” (z --refresh: wykonany), z --board liczba zapisów
  tablicy i plik batcha JSON (--out albo katalog stanu tablicy). --dry-run niczego poza merge-pr --dry-run
  nie zmienia (tablica na kopii stanu). Przy błędzie na stderr „zostało: <kroki>”.
Kody: 0 gotowe, 2 zły argument, 3 i 4 z merge-pr, 6 API GitHuba, 7 krok rejestru, 8 handoff przy --refresh,
  9 noc albo tablica.
POMOC
  exit 0 ;;
esac
NAZWA=after-merge
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"
DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
LIMIT=10

zly() { echo "after-merge: $1 (pnpm after-merge --help)" >&2; exit 2; }
# Absolute path of $1 (it must exist).
abs() { printf '%s/%s\n' "$(cd "$(dirname -- "$1")" && pwd)" "$(basename -- "$1")"; }
trim() { local s=$1; s=${s#"${s%%[![:space:]]*}"}; printf '%s' "${s%"${s##*[![:space:]]}"}"; }
# $1 as one shell word, quoted only when needed.
q() {
  if [[ "$1" =~ ^[A-Za-z0-9_./:@%+=,-]+$ ]]; then printf '%s' "$1"; else printf "'%s'" "${1//\'/\'\\\'\'}"; fi
}

DRY_RUN=0 REFRESH=0 AUTO_G=1 BOARD=0 registry="" stopka_file="" stan="" pr="" outdir=""
maps=() wts=() gs=()
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --refresh) REFRESH=1 ;;
    --no-auto-g) AUTO_G=0 ;;
    --board) BOARD=1 ;;
    --registry) [ -d "${2:-}" ] || zly "--registry wymaga katalogu"; registry=$(cd "$2" && pwd); shift ;;
    --map) [ -f "${2:-}" ] || zly "--map wymaga pliku"; maps+=("$(abs "$2")"); shift ;;
    --stopka) [ -f "${2:-}" ] || zly "--stopka wymaga pliku"; stopka_file=$(abs "$2"); shift ;;
    --stan) [ -f "${2:-}" ] || zly "--stan wymaga pliku"; stan=$(abs "$2"); shift ;;
    --out) [ -d "${2:-}" ] || zly "--out wymaga katalogu"; outdir=$(cd "$2" && pwd); shift ;;
    -*) zly "nieznana opcja $1" ;;
    *)
      if [ -z "$pr" ]; then [[ "$1" =~ ^[0-9]+$ ]] || zly "pierwszy argument to numer PR-a, nie $1"; pr=$1
      elif [[ "$1" =~ ^G-[0-9]+$ ]]; then gs+=("$1")
      else wts+=("$1")
      fi ;;
  esac
  shift
done
[ -n "$pr" ] || zly "brak numeru PR-a"
[ "${#gs[@]}" = 0 ] || [ -n "$registry" ] || zly "G-NNN bez --registry <worktree rejestru>"
[ "$BOARD" = 0 ] || [ -n "$registry" ] || zly "--board bez --registry <worktree rejestru>"
repo=$(repo_of .) || exit 2
out=()

# Steps still ahead, for the „zostało” line of a stop.
left=(scalenie)
[ "${#maps[@]}" = 0 ] || left+=(mapy)
[ -z "$registry" ] || left+=(rejestr noc)
left+=("odświeżenie main")
[ "$BOARD" = 0 ] || left+=(tablica)
zrobione() {
  local k rest=()
  for k in "${left[@]}"; do [ "$k" = "$1" ] || rest+=("$k"); done
  left=("${rest[@]}")
}
# Stop at the first error: the lines so far on stdout, the reason and the steps left on stderr.
stop() {
  local code=$1
  shift
  [ "${#out[@]}" = 0 ] || printf '%s\n' "${out[@]}"
  echo "after-merge: $*" >&2
  [ "${#left[@]}" = 0 ] || echo "after-merge: zostało: ${left[*]}" >&2
  exit "$code"
}

# 0. G-NNN z tytułu i pierwszej sekcji opisu PR-a.
auto="" skipped=()
if [ "${#gs[@]}" = 0 ] && [ -n "$registry" ] && [ "$AUTO_G" = 1 ]; then
  text=$(timeout 60 gh api "repos/$repo/pulls/$pr" --jq '.title + "\n" + ((.body // "") | split("\n## ")[0])') ||
    stop 6 "gh api nie odczytał tytułu i opisu PR-a #$pr"
  for g in $(grep -oE 'G-[0-9]+' <<<"$text" | awk '!seen[$0]++' || true); do
    if grep -qE "^### $g( |$)" "$registry/docs/glitches.md" 2>/dev/null; then gs+=("$g"); else skipped+=("$g"); fi
  done
  auto=" (z PR-a"
  [ "${#skipped[@]}" = 0 ] || auto+="; nie ma w docs/glitches.md: ${skipped[*]}"
  auto+=")"
fi
if [ "${#gs[@]}" -gt 0 ]; then
  [ -n "$stopka_file" ] || [ -n "${ORKIESTRACJA_STOPKA:-}" ] || zly "G-NNN bez stopki (--stopka <plik> albo ORKIESTRACJA_STOPKA)"
fi

# 1. Scalenie.
mopts=()
[ "$DRY_RUN" = 0 ] || mopts+=(--dry-run)
rc=0
line=$(bash "$DIR/merge-pr.sh" "${mopts[@]}" "$pr" "${wts[@]}") || rc=$?
[ "$rc" = 0 ] || stop "$rc" "merge-pr skończył kodem $rc"
zrobione scalenie

# 2. Scalony PR znika z map (dopisek do linii merge-pr).
hit=()
for m in "${maps[@]}"; do
  awk -v pr="$pr" '$0 ~ "^[[:space:]]*" pr "[[:space:]]*[|]" { f = 1 } END { exit !f }' "$m" || continue
  hit+=("$(basename -- "$m")")
  [ "$DRY_RUN" = 0 ] || continue
  tmp=$(mktemp "${TMPDIR:-/tmp}/after-merge.XXXXXX")
  awk -v pr="$pr" '$0 !~ "^[[:space:]]*" pr "[[:space:]]*[|]"' "$m" >"$tmp"
  cat "$tmp" >"$m"
  rm -f "$tmp"
done
if [ "${#hit[@]}" -gt 0 ]; then
  if [ "$DRY_RUN" = 1 ]; then line+="; [dry-run] mapy: #$pr do usunięcia z ${hit[*]}"; else line+="; mapy: #$pr usunięty z ${hit[*]}"; fi
fi
out+=("$line")
zrobione mapy

# 3. Archiwum glitchy w gałęzi rejestru.
if [ "${#gs[@]}" -gt 0 ]; then
  if [ "$DRY_RUN" = 1 ]; then
    out+=("after-merge: [dry-run] w $registry: rej.py g-archive ${gs[*]} $pr$auto, registry-commit")
  else
    for g in "${gs[@]}"; do
      (cd "$registry" && python3 -I tools/rejestry/rej.py g-archive "$g" "$pr" >/dev/null) ||
        stop 7 "rej.py g-archive $g $pr padł w $registry (PR już scalony)"
    done
    ropts=()
    [ -z "$stopka_file" ] || ropts+=(--stopka "$stopka_file")
    [ -z "$stan" ] || ropts+=(--stan "$stan")
    rline=$(cd "$registry" && bash "$DIR/registry-commit.sh" "${ropts[@]}" "archiwum ${gs[*]} po #$pr") ||
      stop 7 "registry-commit padł w $registry (PR już scalony, g-archive zrobione)"
    out+=("after-merge: rejestr ${gs[*]}$auto: $rline")
  fi
elif [ -n "$auto" ]; then
  out+=("after-merge: rejestr: bez archiwum, PR #$pr nie wymienia G-NNN z docs/glitches.md$auto")
fi
zrobione rejestr

# 4. Dziennik nocy.
if [ -n "$registry" ]; then
  night="$registry/tools/orkiestracja/night.sh"
  st=""
  [ ! -f "$night" ] || st=$(bash "$night" --status 2>/dev/null || true)
  if [ ! -f "$night" ]; then
    echo "after-merge: noc: pominięto (brak $night)" >&2
  elif [ "${st%%$'\n'*}" != "night: włączony" ]; then
    echo "after-merge: noc: pominięto (tryb nocny wyłączony)" >&2
  else
    msg="Scalone #$pr"
    if [ "${#gs[@]}" -gt 0 ]; then
      gl=$(printf '%s, ' "${gs[@]}")
      msg+=" (${gl%, })"
    fi
    if [ "$DRY_RUN" = 1 ]; then
      out+=("after-merge: [dry-run] noc: night.sh --log $(q "$msg")")
    else
      bash "$night" --log "$msg" >/dev/null || stop 9 "night.sh --log padł (PR już scalony)"
      out+=("after-merge: noc: dopisano „$msg”")
    fi
  fi
fi
zrobione noc

# 5. Czy scalony PR dotykał packages/.
pkgs=0 page=1
while :; do
  files=$(timeout 60 gh api "repos/$repo/pulls/$pr/files?per_page=100&page=$page" --jq '.[].filename') ||
    stop 6 "gh api nie odczytał plików PR-a #$pr"
  ! grep -q '^packages/' <<<"$files" || pkgs=1
  [ "$(grep -c . <<<"$files" || true)" -ge 100 ] || break
  page=$((page + 1))
done

# Otwarte PR-y z map do odświeżenia main.
todo=() seen=" "
if [ "$pkgs" = 0 ]; then
  out+=("after-merge: PR #$pr nie dotykał packages/, main do innych PR-ów niepotrzebny")
elif [ "${#maps[@]}" = 0 ]; then
  out+=("after-merge: PR #$pr dotykał packages/; bez --map nie wypiszę PR-ów do odświeżenia")
else
  open=$(timeout 60 gh api "repos/$repo/pulls?state=open&per_page=100" --jq '.[] | [(.number | tostring), .title] | @tsv') ||
    stop 6 "gh api nie odczytał otwartych PR-ów"
  main_wt=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
  for map in "${maps[@]}"; do
    mapdir=$(dirname -- "$map")
    while IFS='|' read -r n w d || [ -n "$n" ]; do
      n=${n//[[:space:]]/} w=$(trim "$w") d=$(trim "$d")
      [[ "$n" =~ ^[0-9]+$ ]] && [ "$n" != "$pr" ] && [[ "$seen" != *" $n "* ]] || continue
      t=$(awk -F'\t' -v n="$n" '$1 == n { print "+" $2; exit }' <<<"$open")
      [ -n "$t" ] || continue
      seen+="$n "
      [[ "$w" = /* ]] || w="$main_wt/.claude/worktrees/$w"
      [[ "$d" = /* ]] || d="$mapdir/$d"
      todo+=("$n"$'\t'"$w"$'\t'"$d"$'\t'"${t#+}")
    done <"$map"
  done
  how="komendy"
  [ "$REFRESH" = 0 ] || how="odświeżam"
  [ "$DRY_RUN" = 0 ] || [ "$REFRESH" = 0 ] || how="[dry-run] bez odświeżania"
  src="z mapy"
  [ "${#maps[@]}" = 1 ] || src="z map (${#maps[@]})"
  out+=("after-merge: PR #$pr dotykał packages/; main do ${#todo[@]} otwartych PR-ów $src ($how)")
fi

hopts=()
[ -z "$stopka_file" ] || hopts+=(--stopka "$stopka_file")
failed=0 lines=()
for x in "${todo[@]}"; do
  IFS=$'\t' read -r n w d t <<<"$x"
  if [ "$REFRESH" = 1 ] && [ "$DRY_RUN" = 0 ]; then
    err=$(mktemp "${TMPDIR:-/tmp}/after-merge.XXXXXX")
    rc=0
    res=$(bash "$DIR/handoff.sh" "${hopts[@]}" "$w" "$t" "$d" 2>"$err") || rc=$?
    if [ "$rc" = 0 ]; then lines+=("  #$n: $res"); else
      failed=1
      lines+=("  #$n: BŁĄD kod $rc: $(grep . "$err" | head -n 1)")
    fi
    rm -f "$err"
  else
    lines+=("  #$n: pnpm handoff$( [ -z "$stopka_file" ] || printf ' --stopka %s' "$(q "$stopka_file")") $(q "$w") $(q "$t") $(q "$d")")
  fi
done
zrobione "odświeżenie main"

# The handoff lines that fit beside $out and $1 more lines.
fit() {
  local room=$((LIMIT - ${#out[@]} - $1))
  if [ "${#lines[@]}" -gt "$room" ]; then
    out+=("${lines[@]:0:$((room - 1))}" "  … i jeszcze $((${#lines[@]} - room + 1)) (pełna lista: ${maps[*]})")
  else
    out+=("${lines[@]}")
  fi
}
[ "$failed" = 0 ] || { fit 0; stop 8 "handoff padł przy odświeżeniu (PR już scalony)"; }

# 6. Tablica: plan z rejestru, batche zapisów do plików.
bline=""
if [ "$BOARD" = 1 ]; then
  board="$registry/tools/orkiestracja/refresh-board.py"
  if [ ! -f "$board" ]; then
    bline="after-merge: tablica: pominięto (brak $board)"
  else
    state=${BOARD_STATE:-/root/.claude/tablica} pre="" note=""
    if [ "$DRY_RUN" = 1 ]; then
      dir=$(mktemp -d "${TMPDIR:-/tmp}/after-merge-tablica.XXXXXX")
      for f in sent.json questions.json; do [ ! -f "$state/$f" ] || cp -- "$state/$f" "$dir/"; done
      pre="[dry-run] " note=" (kopia stanu; $state nietknięty)"
      state=$dir
    else
      dir=${outdir:-$state}
      mkdir -p -- "$dir"
    fi
    plan=$(cd "$registry" && BOARD_STATE="$state" python3 -I tools/orkiestracja/refresh-board.py plan) || {
      fit 0
      stop 9 "refresh-board.py plan padł w $registry (PR już scalony)"
    }
    first=${plan%%$'\n'*}
    if [[ "$first" = "tablica aktualna"* ]]; then
      bline="after-merge: ${pre}tablica aktualna, nic do zapisu$note"
    else
      bfiles=() i=0
      while IFS= read -r l; do
        case "$l" in
          "--- batch "*) i=$((i + 1)) ;;
          "["*) printf '%s\n' "$l" >"$dir/board-batch-$i.json"; bfiles+=("$dir/board-batch-$i.json") ;;
        esac
      done <<<"$plan"
      n=$(grep -oE '^[0-9]+' <<<"$first" || echo "?")
      bline="after-merge: ${pre}tablica: $n zapisów w ${#bfiles[@]} batch(ach): ${bfiles[*]}$note; po każdym udanym: refresh-board.py confirm"
    fi
  fi
fi
zrobione tablica

if [ -n "$bline" ]; then fit 1; out+=("$bline"); else fit 0; fi
printf '%s\n' "${out[@]}"
