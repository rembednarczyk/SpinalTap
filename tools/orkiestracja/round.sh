#!/usr/bin/env bash
# Przegląd na początek rundy orkiestratora jednym poleceniem (zmiana 19.12), tylko odczyt. Opis: --help.
#
# Kroki:
#  1. `status.sh` (tabela otwartych PR-ów z CI i mergeable, worktree, raporty); jego blok idzie do --out;
#  2. ostatni przebieg workflow CI na main (`actions/workflows/<ORKIESTRACJA_CI_WORKFLOW, ci.yml>/runs?branch=main`):
#     tytuł, status, wynik, sha; gdy jest w toku, także ostatni zakończony;
#  3. czerwony PR (check-runy head z `check_runs`, common.sh) i czerwony main (joby ostatniego zakończonego przebiegu):
#     każdy padnięty job z run_id, próbą i tym, czy da się go ponowić (przebieg zakończony i run_attempt 1), a dla
#     zakończonego joba do 3 tytułów padniętych testów z logu (vitest „FAIL”/„×”, playwright „✘”, bez ANSI);
#  5. porzucone (abandoned.sh): gałęzie z pracą bez PR-a poza main i glitche „w naprawie” bez PR-a (--registry);
#  6. z --registry zaległe statusy: wpisy „w PR #N” albo „w PR (#N” (`w_pr`, common.sh), których PR nie jest już
#     otwarty, po PR-ze; stdout do 5 linii, całość w --out (strażnik 20.12, #1903);
#  4. zielone i scalalne PR-y od najstarszego; liczba otwartych wobec limitu (ORKIESTRACJA_LIMIT_PR, 5: decyzja
#     użytkownika 19.12, wcześniej 8). PR z listy wstrzymanych (`pnpm state --hold` po NIE PRZYJĘTE; plik
#     ORKIESTRACJA_WSTRZYMANE, common.sh) nie idzie do scalenia mimo zielonego CI: linia „#N wstrzymany: <powód>”;
#     wpis PR-a, który nie jest już otwarty, dostaje podpowiedź `pnpm state --release`.
# Niczego nie uruchamia ani nie ponawia. gh api tylko REST, z timeout 60 i per_page=100. Z ci-wait.sh dzieli
# `check_runs`, `ci_zle` i `job_log` (common.sh): czekanie na koniec CI to nadal `pnpm ci:wait`.
set -euo pipefail
NAZWA=round
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"
DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
LIMIT=20

pomoc() {
  cat <<'EOF'
pnpm round: przegląd na początek rundy orkiestratora, tylko odczyt (PR-y, CI na main, padnięte joby i testy).
Składnia: pnpm round [--out <plik>] [--registry <worktree rejestru>]
Wejście:  repo bieżącego katalogu i jego repo GitHuba (origin albo ORKIESTRACJA_REPO=właściciel/repo); workflow CI
          main z ORKIESTRACJA_CI_WORKFLOW (ci.yml). Woła pnpm status (jego tabela PR-ów) i gh api REST.
Wyjście:  stdout do 20 linii: CI na main (tytuł, status, wynik, sha), „otwarte X/5” (limit z decyzji 19.12,
          ORKIESTRACJA_LIMIT_PR) i liczby PR-ów, przy czerwonym main i każdym
          czerwonym PR-ze padnięte joby (job, run, próba, „ponów: tak|nie”) z do 3 tytułów padniętych testów
          z logu (i przekroczenia czasu z joba „Unit test time”: plik > test: czas (N% z limitu)), PR-y w toku,
          wstrzymane („#N wstrzymany: <powód>”; lista ORKIESTRACJA_WSTRZYMANE, /root/.claude/wstrzymane-pr.txt,
          pisze pnpm state --hold), zielone, scalalne i niewstrzymane PR-y od najstarszego. --out <plik>:
          pełny wynik z blokiem pnpm status. Na końcu „porzucone”: gałęzie z pracą poza main bez PR-a starsze
          niż 2 h i z --registry glitche „w naprawie”/„gotowe na gałęzi” bez PR-a; na stdout tylko gałęzie
          z ostatnim commitem < 24 h (ORKIESTRACJA_SWIEZE_H) i glitche, do 5 linii, reszta liczbą (lista w --out).
          Z --registry potem „zaległe »w PR«”: wpisy rejestru ze statusem „w PR #N” albo „w PR (#N”, których PR
          nie jest już otwarty (zamknięty albo scalony), po PR-ze; na stdout do 5 linii, pełna lista w --out.
          Niczego nie uruchamia ani nie ponawia.
Kody:     0 gotowe (także przy czerwonym CI), 2 zły argument, 6 API GitHuba (stop, na stderr „zostało: <kroki>”).
EOF
}

zly() {
  echo "round: $1 (pnpm round --help)" >&2
  exit 2
}

out="" registry=""
while [ $# -gt 0 ]; do
  case "$1" in
    -h | --help) pomoc; exit 0 ;;
    --registry) [ -d "${2:-}" ] || zly "--registry wymaga katalogu"; registry=$2; shift ;;
    --out) [ -n "${2:-}" ] || zly "--out wymaga pliku"; out=$2; shift ;;
    *) zly "nieznany argument $1" ;;
  esac
  shift
done
[ -z "$out" ] || : 2>/dev/null >"$out" || zly "nie da się pisać do --out $out"
repo=$(repo_of .) || exit 2
api() { timeout 60 gh api "$@" </dev/null; }

left=("pnpm status" "CI na main" "czerwone PR-y i main" "PR-y do scalenia" "porzucone")
zrobione() { left=("${left[@]:1}"); }
stop() {
  echo "round: $*" >&2
  echo "round: zostało: ${left[*]}" >&2
  exit 6
}

# 1. Tabela PR-ów z pnpm status.
rc=0
status=$(bash "$DIR/status.sh") || rc=$?
[ "$rc" = 0 ] || stop "pnpm status skończył kodem $rc"
zrobione
prs=$(api "repos/$repo/pulls?state=open&per_page=100" --jq 'sort_by(.created_at) | .[] | [(.number | tostring), .head.sha, .title] | @tsv') ||
  stop "gh api nie odczytał otwartych PR-ów"
# Wiersze PR-ów statusu: numer, CI, mergeable (TSV).
rows=$(printf '%s\n' "$status" | awk -F'|' '/^\| #[0-9]+ \|/ {
  n = $2; ci = $5; m = $6; gsub(/[ #]/, "", n); gsub(/^ +| +$/, "", ci); gsub(/^ +| +$/, "", m); print n "\t" ci "\t" m }')

# 2. CI na main.
WF=${ORKIESTRACJA_CI_WORKFLOW:-ci.yml}
runs=$(api "repos/$repo/actions/workflows/$WF/runs?branch=main&per_page=100" --jq '.workflow_runs[] |
  [(.id | tostring), .status, (.conclusion // "brak"), .head_sha, (.run_attempt | tostring), ((.display_title // "") | split("\n")[0])] | @tsv') ||
  stop "gh api nie odczytał przebiegów $WF na main"
zrobione
ok_ci() { case "$1" in success | skipped | neutral) return 0 ;; *) return 1 ;; esac; }
main_red=""
if [ -z "$runs" ]; then
  head_lines=("round: main $WF: brak przebiegów")
else
  IFS=$'\t' read -r mid mst mco msha _ mtitle <<<"${runs%%$'\n'*}"
  l="round: main $WF „${mtitle:0:50}”: $mst $mco sha ${msha:0:8}"
  done_run=$(awk -F'\t' '$2 == "completed" { print; exit }' <<<"$runs")
  if [ -n "$done_run" ]; then
    IFS=$'\t' read -r did _ dco dsha datt _ <<<"$done_run"
    [ "$did" = "$mid" ] || l+="; ostatni zakończony: $dco sha ${dsha:0:8}"
    ok_ci "$dco" || main_red="$did"$'\t'"$dco"$'\t'"$dsha"$'\t'"$datt"
  fi
  head_lines=("$l")
fi

# Tytuły padniętych testów z logu joba (stdin, już bez czasu i ANSI z `job_log`), do 3; dłuższy tytuł zastępuje krótszy, który zawiera.
tytuly() {
  awk '
    function add(t,   i) {
      sub(/^[[:space:]]+/, "", t); sub(/[[:space:]]+$/, "", t)
      if (t == "") return
      for (i = 1; i <= n; i++) {
        if (index(a[i], t)) return
        if (index(t, a[i])) { a[i] = t; return }
      }
      a[++n] = t
    }
    /^[[:space:]]*FAIL[[:space:]]/ { t = $0; sub(/^[[:space:]]*FAIL[[:space:]]+/, "", t); sub(/^[A-Za-z0-9_-]+[[:space:]][[:space:]]+/, "", t); add(t); next }
    /^[[:space:]]*✘[[:space:]]/ { t = $0; sub(/^[[:space:]]*✘[[:space:]]+([0-9]+[[:space:]]+)?(\[[^]]*\][[:space:]]+›[[:space:]]+)?/, "", t)
      sub(/[[:space:]]+\([0-9.]+m?s\)$/, "", t); sub(/[[:space:]]+\([0-9.]+m\)$/, "", t); sub(/[[:space:]]+\(retry #[0-9]+\)$/, "", t); add(t); next }
    /^[[:space:]]*×[[:space:]]/ { t = $0; sub(/^[[:space:]]*×[[:space:]]+/, "", t); sub(/[[:space:]]+[0-9]+ms$/, "", t); add(t); next }
    END { for (i = 1; i <= n && i <= 3; i++) print substr(a[i], 1, 160) }'
}

declare -A RUN_INFO=()
# Linie padniętego joba (nazwa $1, wynik $2, id $3) dopisane do $red; bez podpowłoki, żeby stop kończył skrypt.
job() {
  local name=$1 concl=$2 id=$3 info rid att jst rst ratt rr log t
  if ! info=$(api "repos/$repo/actions/jobs/$id" --jq '[(.run_id | tostring), (.run_attempt | tostring), .status] | @tsv' 2>/dev/null); then
    red+=("  $name ($concl): check-run $id bez joba Actions")
    return 0
  fi
  IFS=$'\t' read -r rid att jst <<<"$info"
  if [ -z "${RUN_INFO[$rid]:-}" ]; then
    RUN_INFO[$rid]=$(api "repos/$repo/actions/runs/$rid" --jq '[.status, (.run_attempt | tostring)] | @tsv') ||
      stop "gh api nie odczytał przebiegu $rid"
  fi
  IFS=$'\t' read -r rst ratt <<<"${RUN_INFO[$rid]}"
  if [ "$rst" != completed ]; then rr="nie (przebieg $rst)"
  elif [ "$ratt" != 1 ]; then rr="nie (próba $ratt)"
  else rr=tak
  fi
  red+=("  $name ($concl) job $id run $rid próba $att ponów: $rr")
  [ "$jst" = completed ] || return 0
  if ! log=$(job_log "$repo" "$id"); then
    red+=("    (log niedostępny)")
    return 0
  fi
  # Padnięte testy, potem przekroczenia czasu z joba „Unit test time” (`##[error]… over N% of its 20.0 s limit`).
  # Bez `head`: przy pipefail jego wcześniejsze wyjście (SIGPIPE pisarza) kończyłoby skrypt.
  t=$(printf '%s\n' "$log" | tytuly; printf '%s\n' "$log" | przekroczenia)
  t=$(printf '%s\n' "$t" | sed -n '1,3p')
  [ -n "$t" ] || t="(bez tytułu testu w logu)"
  while IFS= read -r l; do red+=("    $l"); done <<<"$t"
}

# 3. Czerwony main i czerwone PR-y.
red=()
if [ -n "$main_red" ]; then
  IFS=$'\t' read -r did dco dsha datt <<<"$main_red"
  red+=("round: CZERWONY main sha ${dsha:0:8} run $did próba $datt ($dco):")
  jobs=$(api "repos/$repo/actions/runs/$did/jobs?per_page=100" --jq '.jobs[] | [.name, .status, (.conclusion // "brak"), (.id | tostring)] | @tsv') ||
    stop "gh api nie odczytał jobów przebiegu $did"
  bad=$(printf '%s\n' "$jobs" | awk -F'\t' '$2 == "completed" && $3 != "success" && $3 != "skipped" && $3 != "neutral"')
  while IFS=$'\t' read -r name _ concl id; do
    [ -n "$name" ] || continue
    job "$name" "$concl" "$id"
  done <<<"$bad"
fi
n_pr=0 n_green=0 n_red=0 n_run=0 toku=() ready=() held=() open_nums=" "
while IFS=$'\t' read -r num sha title; do
  [ -n "$num" ] || continue
  n_pr=$((n_pr + 1))
  open_nums+="$num "
  hold=""
  if h=$(wstrzymanie "$num"); then
    hold=1
    held+=("round: #$num wstrzymany: ${h%%|*} (od ${h#*|})")
  fi
  ci=$(awk -F'\t' -v n="$num" '$1 == n { print $2; exit }' <<<"$rows")
  m=$(awk -F'\t' -v n="$num" '$1 == n { print $3; exit }' <<<"$rows")
  case "$ci" in
    CZERWONE*)
      n_red=$((n_red + 1))
      red+=("round: CZERWONY #$num „${title:0:50}” sha ${sha:0:8} ($ci):")
      checks=$(check_runs "$repo" "$sha" </dev/null) || stop "gh api nie odczytał check-runów #$num"
      bad=$(printf '%s\n' "$checks" | ci_zle success skipped neutral | awk -F'\t' '$2 == "completed"')
      while IFS=$'\t' read -r name _ concl id; do
        [ -n "$name" ] || continue
        job "$name" "$concl" "$id"
      done <<<"$bad" ;;
    zielone*)
      n_green=$((n_green + 1))
      if [[ "$m" = tak* ]] && [ -z "$hold" ]; then
        s=${m#tak (}; s=${s%)}
        if [ "$s" = clean ]; then ready+=("#$num"); else ready+=("#$num ($s)"); fi
      fi ;;
    *) n_run=$((n_run + 1)); toku+=("#$num (${ci:-brak w status})") ;;
  esac
done <<<"$prs"
zrobione
zrobione

lim=${ORKIESTRACJA_LIMIT_PR:-5}
note=""
[ "$n_pr" -lt "$lim" ] || note="; limit, nowy PR dopiero przy < $lim"
head_lines+=("round: PR-y otwarte $n_pr/$lim: zielone $n_green, CZERWONE $n_red, w toku/inne $n_run$note")
foot=()
[ "${#toku[@]}" = 0 ] || foot+=("round: w toku: $(printf '%s, ' "${toku[@]}" | sed 's/, $//')")
foot+=("${held[@]}")
# Holds of PRs no longer open: one line with the command that takes them off.
stale=()
hf=$(wstrzymane_plik)
if [ -f "$hf" ]; then
  while IFS='|' read -r n _ || [ -n "$n" ]; do
    n=${n//[[:space:]#]/}
    [[ "$n" =~ ^[0-9]+$ ]] && [[ "$open_nums" != *" $n "* ]] && stale+=("$n")
  done <"$hf"
fi
[ "${#stale[@]}" = 0 ] || foot+=("round: wstrzymane, a nie otwarte: $(printf '#%s, ' "${stale[@]}" | sed 's/, $//') (pnpm state --release <PR>)")
if [ "${#ready[@]}" = 0 ]; then foot+=("round: do scalenia: brak zielonych i scalalnych")
else foot+=("round: do scalenia od najstarszego: $(printf '%s, ' "${ready[@]}" | sed 's/, $//')")
fi

# 5. Porzucona praca (strażnik 19.12): gałęzie bez PR-a poza main, glitche „w naprawie” bez PR-a.
aopts=()
[ -z "$registry" ] || aopts+=(--registry "$registry")
rc=0
ab=$(bash "$DIR/abandoned.sh" "${aopts[@]}") || rc=$?
[ "$rc" = 0 ] || stop "wykrywacz porzuconej pracy skończył kodem $rc"
zrobione
abl=() abshort=() abfull=()
[ -z "$ab" ] || mapfile -t abl <<<"$ab"
noreg=""
[ -n "$registry" ] || noreg=", rejestr nie sprawdzony (--registry)"
if [ "${#abl[@]}" = 0 ]; then
  abshort=("round: porzucone: brak$noreg")
  abfull=("${abshort[@]}")
else
  abshort=("round: porzucone (${#abl[@]})$noreg:")
  abfull=("${abshort[@]}")
  # Na ekran tylko świeże gałęzie (ostatni commit < ORKIESTRACJA_SWIEZE_H, 24 h) i glitche z rejestru, do 5 linii;
  # reszta jako liczba, pełna lista w --out (oszczędność kontekstu orkiestratora, 20.12).
  fresh=() older=0 fh=${ORKIESTRACJA_SWIEZE_H:-24}
  for l in "${abl[@]}"; do
    abfull+=("  $l")
    if [[ $l =~ ostatni\ ([0-9]+)\ h\ temu ]] && [ "${BASH_REMATCH[1]}" -ge "$fh" ]; then older=$((older + 1))
    elif [[ $l == gałęzie:* ]]; then older=$((older + 1))
    else fresh+=("$l")
    fi
  done
  for l in "${fresh[@]:0:5}"; do abshort+=("  $l"); done
  [ "${#fresh[@]}" -le 5 ] || older=$((older + ${#fresh[@]} - 5))
  [ "$older" = 0 ] || abshort+=("  … i jeszcze $older starszych lub zbiorczych (pełna lista w --out)")
fi

# 6. Zaległe statusy (strażnik 20.12, #1903): wpisy rejestru „w PR #N” albo „w PR (#N”, których PR nie jest już
# otwarty (ta sama lista otwartych PR-ów co wyżej), zgrupowane po PR-ze; na stdout do ZALEGLE_MAX linii, całość w --out.
ZALEGLE_MAX=5
zshort=() zfull=()
if [ -n "$registry" ] && [ -f "$registry/docs/glitches.md" ]; then
  zl=$(w_pr "$registry/docs/glitches.md" | awk -F'\t' -v open="$open_nums" '!index(open, " " $2 " ")' | sort -s -t$'\t' -k2,2n)
  if [ -n "$zl" ]; then
    mapfile -t zpr < <(awk -F'\t' '$2 != p { if (p != "") print "  #" p ": " l; p = $2; l = $1; next } { l = l ", " $1 } END { print "  #" p ": " l }' <<<"$zl")
    zfull=("round: zaległe „w PR” przy PR-ach nie otwartych ($(grep -c . <<<"$zl") wpisów; archiwum albo „częściowo …”):" "${zpr[@]}")
    if [ "${#zpr[@]}" -lt "$ZALEGLE_MAX" ]; then zshort=("${zfull[@]}")
    else zshort=("${zfull[0]}" "${zpr[@]:0:$((ZALEGLE_MAX - 2))}" "  … i jeszcze $((${#zpr[@]} - ZALEGLE_MAX + 2)) PR-ów (pełna lista w --out)")
    fi
  fi
fi

full=$(printf '%s\n' "${head_lines[@]}" "${red[@]}" "${foot[@]}" "${abfull[@]}" "${zfull[@]}")
if [ -n "$out" ]; then
  printf '%s\n\n%s\n' "$full" "$status" >"$out"
fi
room=$((LIMIT - ${#head_lines[@]} - ${#foot[@]} - ${#abshort[@]} - ${#zshort[@]}))
if [ "${#red[@]}" -gt "$room" ]; then
  where="--out <plik>"
  [ -z "$out" ] || where=$out
  red=("${red[@]:0:$((room - 1))}" "  … i jeszcze $((${#red[@]} - room + 1)) linii (pełny wynik: $where)")
fi
printf '%s\n' "${head_lines[@]}" "${red[@]}" "${foot[@]}" "${abshort[@]}" "${zshort[@]}"
[ -z "$out" ] || echo "round: pełny wynik z tabelą pnpm status w $out" >&2
