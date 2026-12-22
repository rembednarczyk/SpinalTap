#!/usr/bin/env bash
# Stan pracy orkiestratora jednym poleceniem (ADR-0122 P10): otwarte PR-y z CI, odświeżenie mapy, worktree, raporty.
# Opis: --help. Check-runy z `check_runs` (common.sh). Zmienna ORKIESTRACJA_SCRATCHPAD zastępuje --scratchpad.
set -euo pipefail
NAZWA=status
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

pomoc() {
  cat <<'EOF'
pnpm status: otwarte PR-y z CI, odświeżenie mapy, worktree repo i najnowsze raporty agentów w jednym bloku (ADR-0122 P10).
Składnia: pnpm status [--zapisz <plik>] [--scratchpad <katalog>]
Wejście:  repo bieżącego katalogu (git fetch origin main przed liczeniem ahead/behind) i jego repo GitHuba
          (origin albo ORKIESTRACJA_REPO=właściciel/repo); --scratchpad (albo ORKIESTRACJA_SCRATCHPAD): katalog
          z plikami *-raport.md.
Wyjście:  stdout, blok Markdown: tabela PR-ów (numer, gałąź, head 8 znaków, CI zielone/CZERWONE/w toku z liczbami,
          mergeable), ostatni przebieg workflow map-refresh (wynik, data, adres; „w toku” z wynikiem poprzedniego)
          i gałęzie map-refresh/* bez PR-a (otwartego ani zamkniętego; G-1904), tabela worktree (ścieżka, gałąź, +przed/-za origin/main, lock), 5 najnowszych raportów
          (czas, nazwa). --zapisz <plik> podmienia w pliku tylko treść między liniami `<!-- auto -->`
          i `<!-- /auto -->` (bez bloku: dopisuje go na końcu; brak pliku: tworzy); reszta pliku bez zmian.
Kody:     0 gotowe, 2 zły argument albo blok bez linii zamykającej, 6 API GitHuba.
EOF
}

zly() {
  echo "status: $1 (pnpm status --help)" >&2
  exit 2
}

zapisz="" scratch="${ORKIESTRACJA_SCRATCHPAD:-}"
while [ $# -gt 0 ]; do
  case "$1" in
    -h | --help) pomoc; exit 0 ;;
    --zapisz) [ -n "${2:-}" ] || zly "--zapisz wymaga pliku"; zapisz=$2; shift ;;
    --scratchpad) [ -d "${2:-}" ] || zly "--scratchpad wymaga katalogu"; scratch=$2; shift ;;
    *) zly "nieznany argument $1" ;;
  esac
  shift
done
repo=$(repo_of .) || exit 2
git fetch -q origin main 2>/dev/null || echo "status: uwaga: git fetch origin main nieudany, ahead/behind wobec starego origin/main" >&2

# CI z linii `check_runs` ($1): zielone 23/23, CZERWONE 2/23 (z w toku), w toku 5/23, brak runów.
ci_opis() {
  [ -n "$1" ] || { echo "brak runów"; return; }
  local total toku czer
  total=$(printf '%s\n' "$1" | wc -l)
  toku=$(printf '%s\n' "$1" | awk -F'\t' '$2 != "completed"' | wc -l)
  czer=$(printf '%s\n' "$1" | ci_zle success skipped neutral | awk -F'\t' '$2 == "completed"' | wc -l)
  if [ "$czer" -gt 0 ]; then
    printf 'CZERWONE %s/%s' "$czer" "$total"
    [ "$toku" = 0 ] || printf ', w toku %s' "$toku"
    printf '\n'
  elif [ "$toku" -gt 0 ]; then
    echo "w toku $toku/$total"
  else
    echo "zielone $total/$total"
  fi
}

prs=$(gh api "repos/$repo/pulls?state=open&per_page=100" --jq '.[] | [.number, .head.ref, .head.sha] | @tsv') || {
  echo "status: gh api nie odczytał otwartych PR-ów" >&2
  exit 6
}
pr_rows=() n_pr=0
while IFS=$'\t' read -r num ref sha; do
  [ -n "$num" ] || continue
  n_pr=$((n_pr + 1))
  ci="błąd API"
  runs=$(check_runs "$repo" "$sha" </dev/null) && ci=$(ci_opis "$runs")
  merge=$(gh api "repos/$repo/pulls/$num" --jq '[(.mergeable | tostring), (.mergeable_state // "?")] | @tsv' </dev/null) || merge=$'?\tbłąd API'
  IFS=$'\t' read -r m mstate <<<"$merge"
  case "$m" in true) m=tak ;; false) m=nie ;; *) m="?" ;; esac
  pr_rows+=("| #$num | $ref | ${sha:0:8} | $ci | $m ($mstate) |")
done <<<"$prs"

# Cotygodniowe odświeżenie mapy (G-1904): bez tej linii jego czerwień od 14.11 nie była nigdzie widoczna.
mapa="błąd API"
if runs=$(gh api "repos/$repo/actions/workflows/map-refresh.yml/runs?per_page=10" \
  --jq '.workflow_runs[] | [.status, (.conclusion // "brak"), .created_at[0:10], .html_url] | @tsv' </dev/null); then
  mapa="brak przebiegów"
  [ -z "$runs" ] || mapa=$(printf '%s\n' "$runs" | awk -F'\t' '
    $1 != "completed" { if (!toku) toku = "w toku od " $3 " (" $4 "); " ; next }
    { w = ($2 == "success") ? "zielony" : "CZERWONY (" $2 ")"; print toku "ostatni " w " " $3 ", " $4; found = 1; exit }
    END { if (!found) print toku "bez zakończonego przebiegu" }')
fi
osierocone="" n_os=0
if refs=$(gh api "repos/$repo/git/matching-refs/heads/map-refresh" --jq '.[].ref' </dev/null); then
  while read -r ref; do
    [[ "$ref" == refs/heads/map-refresh/* ]] || continue
    b=${ref#refs/heads/}
    ile=$(gh api "repos/$repo/pulls?head=${repo%%/*}:$b&state=all&per_page=1" --jq 'length' </dev/null) || ile="?"
    [ "$ile" = 0 ] || [ "$ile" = "?" ] || continue
    [ "$ile" = 0 ] || b="$b (PR: błąd API)"
    n_os=$((n_os + 1))
    osierocone+="${osierocone:+, }$b"
  done <<<"$refs"
else
  osierocone="błąd API" n_os="?"
fi

# Worktree z `git worktree list --porcelain`: ścieżka, HEAD, gałąź, lock (TSV).
wts=$(git worktree list --porcelain | awk '
  function out() { if (p != "") printf "%s\t%s\t%s\t%s\n", p, h, b, l; p = ""; h = ""; b = "(odłączony)"; l = "" }
  BEGIN { b = "(odłączony)" }
  /^worktree / { out(); p = substr($0, 10) }
  /^HEAD / { h = $2 }
  /^branch / { b = substr($0, 8); sub(/^refs\/heads\//, "", b) }
  /^bare$/ { b = "(bare)" }
  /^locked/ { l = substr($0, 8); if (l == "") l = "tak" }
  END { out() }')
wt_rows=() n_wt=0
while IFS=$'\t' read -r path head branch lock; do
  [ -n "$path" ] || continue
  n_wt=$((n_wt + 1))
  ab="?"
  if [ -n "$head" ] && lr=$(git rev-list --left-right --count "origin/main...$head" 2>/dev/null); then
    read -r behind ahead <<<"$lr"
    ab="+$ahead/-$behind"
  fi
  wt_rows+=("| $path | $branch | $ab | ${lock:-nie} |")
done <<<"$wts"

raporty=""
if [ -n "$scratch" ]; then
  raporty=$(find "$scratch" -maxdepth 1 -type f -name '*-raport.md' -printf '%T@\t%TY-%Tm-%Td %TH:%TM\t%f\n' |
    sort -t$'\t' -k1,1nr | head -n 5 | awk -F'\t' '{ printf "- %s %s\n", $2, $3 }')
fi

blok=$(
  echo "Stan z $(date -u '+%Y-%m-%d %H:%M') UTC (pnpm status)."
  echo
  echo "### PR-y otwarte ($n_pr)"
  echo "| PR | gałąź | head | CI | mergeable |"
  echo "|---|---|---|---|---|"
  [ "$n_pr" = 0 ] || printf '%s\n' "${pr_rows[@]}"
  echo
  echo "### Odświeżenie mapy (map-refresh)"
  echo "- Przebieg: $mapa"
  echo "- Gałęzie bez PR-a ($n_os): ${osierocone:-brak}"
  echo
  echo "### Worktree ($n_wt)"
  echo "| ścieżka | gałąź | wobec origin/main | lock |"
  echo "|---|---|---|---|"
  [ "$n_wt" = 0 ] || printf '%s\n' "${wt_rows[@]}"
  echo
  if [ -z "$scratch" ]; then
    echo "### Raporty: scratchpad nie podany (--scratchpad)"
  else
    echo "### Raporty (5 najnowszych w $scratch)"
    printf '%s\n' "${raporty:-- brak}"
  fi
)
printf '%s\n' "$blok"
[ -n "$zapisz" ] || exit 0

# Podmiana bloku: bajty przed `<!-- auto -->\n` i od `<!-- /auto -->` zostają, jak były.
OTW='<!-- auto -->'
ZAM='<!-- /auto -->'
start="" end=""
[ ! -f "$zapisz" ] || start=$(grep -abxF -m1 "$OTW" "$zapisz" | cut -d: -f1 || true)
if [ -n "$start" ]; then
  end=$(grep -abxF "$ZAM" "$zapisz" | cut -d: -f1 | awk -v s="$start" '$1 > s { print; exit }' || true)
  [ -n "$end" ] || zly "$zapisz ma $OTW bez $ZAM po nim; popraw ręcznie"
fi
tmp=$(mktemp "${TMPDIR:-/tmp}/stan.XXXXXX")
if [ -n "$start" ]; then
  { head -c $((start + ${#OTW} + 1)) "$zapisz"; printf '%s\n' "$blok"; tail -c +$((end + 1)) "$zapisz"; } >"$tmp"
else
  {
    if [ -s "$zapisz" ]; then
      cat "$zapisz"
      [ -z "$(tail -c 1 "$zapisz")" ] || printf '\n'
    fi
    printf '%s\n%s\n%s\n' "$OTW" "$blok" "$ZAM"
  } >"$tmp"
fi
cat "$tmp" >"$zapisz"
rm -f "$tmp"
echo "status: blok auto zapisany w $zapisz" >&2
