#!/usr/bin/env bash
# Czekanie na koniec CI head PR-a albo commita (ADR-0122 P9), dla orkiestratora i weryfikatora. Opis: --help.
# Check-runy z `check_runs` (common.sh, jak merge-pr.sh); logi padniętych jobów z `job_log` (common.sh, jak round.sh).
# Zmienne testu: ORKIESTRACJA_ODSTEP (pierwszy odstęp, s; rośnie ×1,5 do czterokrotności), ORKIESTRACJA_BEZ_RUNOW (s).
set -euo pipefail
NAZWA=ci
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

pomoc() {
  cat <<'EOF'
pnpm ci:wait: czeka, aż wszystkie check-runy head PR-a albo commita się zakończą (ADR-0122 P9).
Składnia: pnpm ci:wait <PR|sha> [--bg] [--limit <s>] [--out <plik>]
Wejście:  numer PR-a (head z gh api …/pulls/<PR>) albo sha commita (7-40 znaków hex). Repo z origin bieżącego
          katalogu albo ORKIESTRACJA_REPO=właściciel/repo. --limit: najdłuższe czekanie w sekundach (3600).
          --bg niczego nie zmienia: znaczy wywołanie z run_in_background (jedno powiadomienie po końcu
          zamiast strumienia zdarzeń PR-a). Odpytuje co 30 s, odstęp rośnie do 120 s.
Wyjście:  stdout, pierwsza linia: `ci: PR #N sha <sha> zielone 23/23` albo
          `ci: CZERWONE 2/23: <nazwa (wynik)>, …; PR #N sha <sha>`, przy czerwonym do 30 linii
          `  <job>: <linia błędu z logu>`; `ci: LIMIT …` albo `ci: brak check-runów …` przy kodzie 4.
          --out <plik> dostaje to samo co stdout.
Kody:     0 zielone (success, skipped, neutral), 2 zły argument, 3 czerwone, 4 limit albo brak check-runów
          po 5 min, 6 API GitHuba (3 nieudane odczyty z rzędu albo PR nie do odczytu).
EOF
}

zly() {
  echo "ci: $1 (pnpm ci:wait --help)" >&2
  exit 2
}

limit=3600 out="" cel=""
while [ $# -gt 0 ]; do
  case "$1" in
    -h | --help) pomoc; exit 0 ;;
    --bg) ;;
    --limit) [[ "${2:-}" =~ ^[0-9]+$ ]] || zly "--limit wymaga liczby sekund"; limit=$2; shift ;;
    --out) [ -n "${2:-}" ] || zly "--out wymaga pliku"; out=$2; shift ;;
    -*) zly "nieznana opcja $1" ;;
    *) [ -z "$cel" ] || zly "podaj jeden PR albo sha"; cel=$1 ;;
  esac
  shift
done
[ -n "$cel" ] || zly "brak PR-a albo sha"
[ -z "$out" ] || : 2>/dev/null >"$out" || zly "nie da się pisać do --out $out"
repo=$(repo_of .) || exit 2

if [[ "$cel" =~ ^[0-9]{1,6}$ ]]; then
  sha=$(gh api "repos/$repo/pulls/$cel" --jq .head.sha) || { echo "ci: gh api nie odczytał PR-a #$cel" >&2; exit 6; }
  kto="PR #$cel sha $sha"
elif [[ "$cel" =~ ^[0-9a-f]{7,40}$ ]]; then
  sha=$cel
  kto="sha $sha"
else
  zly "to ani numer PR-a, ani sha: $cel"
fi

# Wynik na stdout i do --out.
pisz() {
  printf '%s\n' "$1"
  [ -z "$out" ] || printf '%s\n' "$1" >"$out"
}

# Do 30 linii błędów z logów jobów (TSV z check_runs na stdin), najwyżej 10 z jednego joba.
BLAD='##\[error\]|(^|[[:space:]])(FAIL|ERROR|ERR!)([[:space:]]|:|$)|[A-Za-z]*Error:|error TS[0-9]+|[1-9][0-9]* failed|✗|×'
logi() {
  local name status concl id log lines n=0
  while IFS=$'\t' read -r name status concl id; do
    [ "$n" -lt 30 ] || break
    if ! log=$(job_log "$repo" "$id"); then
      lines="(log niedostępny)"
    else
      # Przekroczenia czasu z joba „Unit test time” skrócone do pliku, testu i czasu (`przekroczenia`, common.sh).
      lines=$(printf '%s\n' "$log" | przekroczenia
        printf '%s\n' "$log" | grep -aE "$BLAD" | grep -avE 'Process completed with exit code|over [0-9]+% of its [0-9.]+ s limit' || true)
      lines=$(printf '%s\n' "$lines" | sed -n '1,10p')
      [ -n "$lines" ] || lines="(bez linii błędu; ostatnia: $(printf '%s\n' "$log" | { grep -av '^[[:space:]]*$' || true; } | tail -n 1))"
    fi
    while IFS= read -r l; do
      [ "$n" -lt 30 ] || break
      printf '  %s: %s\n' "$name" "${l:0:200}"
      n=$((n + 1))
    done <<<"$lines"
  done
}

odstep=${ORKIESTRACJA_ODSTEP:-30}
maks=$((odstep * 4))
bez_runow=${ORKIESTRACJA_BEZ_RUNOW:-300}
start=$SECONDS
bledy=0
while :; do
  runs=""
  if runs=$(check_runs "$repo" "$sha"); then
    bledy=0
    if [ -n "$runs" ] && [ -z "$(printf '%s\n' "$runs" | awk -F'\t' '$2 != "completed"')" ]; then break; fi
  else
    bledy=$((bledy + 1))
    [ "$bledy" -lt 3 ] || { echo "ci: gh api nie odczytał check-runów $sha 3 razy z rzędu" >&2; exit 6; }
  fi
  minelo=$((SECONDS - start))
  if [ "$bledy" = 0 ] && [ -z "$runs" ] && { [ "$minelo" -ge "$bez_runow" ] || [ "$minelo" -ge "$limit" ]; }; then
    # Próg, nie zegar: $minelo zależy od granicy sekundy i od czasu odpowiedzi API (G-1299).
    pisz "ci: brak check-runów po $((bez_runow < limit ? bez_runow : limit)) s; $kto (CI nie ruszyło?)"
    exit 4
  fi
  if [ "$minelo" -ge "$limit" ]; then
    total=$(printf '%s\n' "$runs" | wc -l)
    toku=$(printf '%s\n' "$runs" | awk -F'\t' '$2 != "completed"')
    nazwy=$(printf '%s\n' "$toku" | head -n 10 | awk -F'\t' '{ printf "%s%s", (NR > 1 ? ", " : ""), $1 }')
    pisz "ci: LIMIT $limit s, w toku $(printf '%s\n' "$toku" | wc -l)/$total: $nazwy; $kto"
    exit 4
  fi
  zostalo=$((limit - minelo))
  sleep $((odstep < zostalo ? odstep : zostalo))
  odstep=$((odstep * 3 / 2 < maks ? odstep * 3 / 2 : maks))
done

total=$(printf '%s\n' "$runs" | wc -l)
zle=$(printf '%s\n' "$runs" | ci_zle success skipped neutral)
if [ -z "$zle" ]; then
  pisz "ci: $kto zielone $total/$total"
  exit 0
fi
nazwy=$(printf '%s\n' "$zle" | awk -F'\t' '{ printf "%s%s (%s)", (NR > 1 ? ", " : ""), $1, $3 }')
pisz "ci: CZERWONE $(printf '%s\n' "$zle" | wc -l)/$total: $nazwy; $kto
$(printf '%s\n' "$zle" | logi)"
exit 3
