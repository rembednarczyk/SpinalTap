#!/usr/bin/env bash
# Wszystko po zielonym CI i werdykcie weryfikatora jednym poleceniem (ADR-0122, zmiana 17.12, P24), dla orkiestratora.
# Działa w repo bieżącego katalogu (checkout orkiestratora).
#
#   tools/orkiestracja/after-merge.sh [--dry-run] [--refresh | --refresh=<PR,PR…>] [--registry <worktree rejestru>]
#     [--map <plik>]... [--stopka <plik>] [--stan <plik>] [--no-auto-g] [--journal] [--board | --no-board] [--out <katalog>]
#     [--no-main-check] <PR> [<worktree agenta>...] [G-NNN...]
#
# Kroki (zmiana 19.12: auto-G, kilka map, noc, dziennik stanu, tablica, main do PR-ów tylko na żądanie):
#  -. PR wstrzymany (`pnpm state --hold`, lista ORKIESTRACJA_WSTRZYMANE): kod 10 przed jakimkolwiek krokiem;
#     PR wstrzymany z listy --refresh=<…> pominięty (handoff wypchnąłby niezweryfikowane poprawki autora);
#  0. bez podanych G-NNN, z --registry i bez --no-auto-g: G-NNN z nawiasu na końcu tytułu PR-a („(G-1799)”,
#     „(G-1787, G-1788)”) i z linii opisu zaczynających się od „Naprawia:” (20.12; G wspomniane gdzie indziej
#     nie idą do archiwum), tylko te, które mają wpis „### G-NNN” w <registry>/docs/glitches.md;
#  1. `merge-pr.sh <PR> <worktree...>`; jego kod błędu kończy skrypt; kod 4 (main zmienił wspólne albo wrażliwe
#     pliki) z --refresh: `handoff.sh` tego PR-a (worktree i opis z mapy) i kod 4, PR czeka na nowe CI;
#  2. każda mapa (--map, kilka razy) traci linię `<PR>|…` scalonego PR-a;
#  3. G-NNN: w worktree rejestru `rej.py g-archive G-NNN <PR>` dla każdego, potem `registry-commit.sh`
#     („docs(rejestr): archiwum G-… po #<PR>”, --stan przekazany dalej);
#  4. `night.sh --log "Scalone #<PR> (G-…)"`, gdy `night.sh --status` mówi „night: włączony” (inaczej linia
#     „pominięto” na stderr); z --journal ta sama linia przez `state.sh --journal` do dziennika stanu;
#  5. bez rozsyłki main (decyzja użytkownika 19.12): najwyżej jedna linia z otwartymi PR-ami, które dzielą pliki
#     ze scalonym (`gh api …/pulls/<n>/files` każdego, strony po 100), jako informacja; --refresh=<PR,PR…>:
#     `handoff.sh` każdego z listy (worktree i opis z map: linie `PR|worktree|plik-opisu.md`, worktree względem
#     <główny worktree>/.claude/worktrees, opis względem katalogu mapy), z --dry-run tylko komendy;
#  6. --board: `refresh-board.py --registry <registry> plan`; batche zapisów idą do plików board-batch-<i>.json
#     w --out albo w katalogu stanu tablicy (BOARD_STATE, /root/.claude/tablica). Przy włączonym trybie nocnym
#     (`night.sh --status`) z --registry --board idzie sam, chyba że --no-board (20.12: tablica stała w nocy 6,5 h);
#  7. main-check (20.12, #1970 i #1963 scalone po sobie dały czerwony main, wykryty po 40 min): `main-check.sh <sha>`
#     z sha scalenia z linii merge-pr („sha <40 hex>”), testy powiązane plików pakietów w osobnym worktree;
#     --no-main-check wyłącza, z --dry-run tylko komenda. Kod 12 (czerwone) albo 13 (czas, przygotowanie) po
#     wszystkich krokach; ma pierwszeństwo przed kodem 11 (czerwony main pilniejszy, zaległy status jest na stderr).
# night.sh, state.sh i refresh-board.py z tego katalogu (repo), nie z worktree rejestru.
# Wynik (stdout): do 10 linii. --dry-run przekazuje --dry-run do merge-pr i state.sh; mapy, rejestr i noc tylko
# opisuje, a tablicę liczy na kopii stanu w katalogu tymczasowym. Przy błędzie na stderr linia „zostało: <kroki>”.
# Kody: kody merge-pr (2, 3, 4, 6, 10), 2 zły argument, 6 API GitHuba, 7 krok rejestru, 8 któryś handoff przy
# --refresh, 9 noc, dziennik stanu albo tablica, 10 PR wstrzymany po NIE PRZYJĘTE (nic nie zrobione), 11 po
# wszystkich krokach w docs/glitches.md rejestru zostały wpisy ze statusem „w PR #<PR>” albo „w PR (#<PR>”
# scalonego PR-a (lista G na stderr; „częściowo …” z numerem PR-a dozwolone), 12 main czerwony po scaleniu
# (main-check), 13 main-check bez wyniku (przekroczony czas albo przygotowanie worktree).
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Po weryfikacji: scalenie PR-a, archiwum glitchy, mapy, noc, dziennik, odświeżenie main i tablica (ADR-0122 P24).
Użycie: pnpm after-merge [--dry-run] [--refresh | --refresh=<PR,PR…>] [--registry <worktree>] [--map <plik>]...
  [--stopka <plik>] [--stan <plik>] [--no-auto-g] [--journal] [--board | --no-board] [--out <katalog>]
  [--no-main-check] <PR> [<worktree>...] [G-NNN...]
Wejście: jak merge-pr; G-NNN (bez nich, z --registry: G z nawiasu na końcu tytułu PR-a i z linii opisu
  „Naprawia:”, obecne w docs/glitches.md rejestru; --no-auto-g wyłącza) wymaga stopki (--stopka albo
  ORKIESTRACJA_STOPKA); --map (można kilka): linie „PR|worktree|plik-opisu.md”; scalony PR znika z każdej.
Wyjście: do 10 linii: wynik merge-pr, rejestr („<sha> G-<n>”), wpis nocy (pnpm night, gdy włączona), z --journal
  linia dziennika (pnpm state), jedna linia z otwartymi PR-ami o wspólnych plikach, z --board (w trybie nocnym
  sam, chyba że --no-board) zapisy tablicy i plik batcha JSON. --refresh: main do PR-a przy kodzie 4 merge-pr,
  --refresh=<lista>: main do PR-ów z listy (pnpm handoff). Na końcu linia pnpm main-check <sha scalenia>
  (testy powiązane plików pakietów na main w osobnym worktree; --no-main-check wyłącza, --dry-run: komenda).
  --dry-run zmienia tylko to, co merge-pr --dry-run.
Kody: 0 gotowe, 2 zły argument, 3 i 4 z merge-pr, 6 API GitHuba, 7 krok rejestru, 8 handoff przy --refresh,
  9 noc, dziennik albo tablica, 10 PR wstrzymany (pnpm state --hold; --refresh pomija wstrzymane), 11 zaległy
  status: po krokach rejestr ma wpisy „w PR #<PR>”/„w PR (#<PR>” scalonego PR-a (G na stderr; „częściowo …”
  dozwolone), 12 main czerwony po scaleniu (main-check; przed kodem 11), 13 main-check bez wyniku (czas,
  przygotowanie). Błąd: na stderr „zostało: <kroki>”.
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

DRY_RUN=0 REFRESH=0 refresh_prs=() AUTO_G=1 MAIN_CHECK=1 BOARD=0 NO_BOARD=0 JOURNAL=0 registry="" stopka_file="" stan="" pr="" outdir=""
maps=() wts=() gs=()
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --refresh) REFRESH=1 ;;
    --refresh=*)
      REFRESH=1
      IFS=, read -r -a refresh_prs <<<"${1#--refresh=}"
      for n in "${refresh_prs[@]}"; do [[ "$n" =~ ^[0-9]+$ ]] || zly "--refresh=<PR,PR…> wymaga numerów, nie $n"; done ;;
    --no-auto-g) AUTO_G=0 ;;
    --board) BOARD=1 ;;
    --no-board) NO_BOARD=1 ;;
    --journal) JOURNAL=1 ;;
    --no-main-check) MAIN_CHECK=0 ;;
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
[ "$BOARD" = 0 ] || [ "$NO_BOARD" = 0 ] || zly "--board i --no-board naraz"
# Tryb nocny (ten sam znacznik co night.sh): tablica zawsze, chyba że --no-board (20.12: w nocy 19/20.12 stała 6,5 h).
night_on=0 board_note=""
st=$(bash "$DIR/night.sh" --status 2>/dev/null || true)
[ "${st%%$'\n'*}" != "night: włączony" ] || night_on=1
if [ "$night_on" = 1 ] && [ "$BOARD" = 0 ] && [ "$NO_BOARD" = 0 ]; then
  if [ -n "$registry" ]; then BOARD=1 board_note=" (tryb nocny)"
  else echo "after-merge: tablica: pominięta mimo trybu nocnego (bez --registry)" >&2
  fi
fi
repo=$(repo_of .) || exit 2
out=()

# Steps still ahead, for the „zostało” line of a stop.
left=(scalenie)
[ "${#maps[@]}" = 0 ] || left+=(mapy)
[ -z "$registry" ] || left+=(rejestr)
left+=(noc)
[ "$JOURNAL" = 0 ] || left+=(dziennik)
left+=("odświeżenie main")
[ "$BOARD" = 0 ] || left+=(tablica)
[ "$MAIN_CHECK" = 0 ] || left+=(main-check)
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

# A held PR (NIE PRZYJĘTE, the author's fixes not pushed yet) stops before any step, its CI green or not.
if h=$(wstrzymanie "$pr"); then
  stop 10 "PR #$pr wstrzymany: ${h%%|*} (od ${h#*|}); po PRZYJĘTE pnpm handoff zdejmie wstrzymanie, ręcznie: pnpm state --release $pr"
fi

main_wt=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
# Worktree and description of PR $1 from the first map that lists it (TSV), code 1 when none does.
map_entry() {
  local map n w d
  for map in "${maps[@]}"; do
    while IFS='|' read -r n w d || [ -n "$n" ]; do
      n=${n//[[:space:]]/}
      [ "$n" = "$1" ] || continue
      w=$(trim "$w") d=$(trim "$d")
      [[ "$w" = /* ]] || w="$main_wt/.claude/worktrees/$w"
      [[ "$d" = /* ]] || d="$(dirname -- "$map")/$d"
      printf '%s\t%s\n' "$w" "$d"
      return 0
    done <"$map"
  done
  return 1
}
hopts=()
[ -z "$stopka_file" ] || hopts+=(--stopka "$stopka_file")
# Main into PR $1 titled $2: `handoff.sh` (with --dry-run only its command); its line in $hline, its code in $hrc.
refresh_one() {
  local n=$1 t=$2 e w d err res h
  hrc=0
  # A held PR's worktree holds the author's fixes not yet accepted: a handoff would push them.
  if h=$(wstrzymanie "$n"); then hline="  #$n: pominięty, wstrzymany: ${h%%|*}"; return; fi
  if ! e=$(map_entry "$n"); then hrc=2; hline="  #$n: BŁĄD: nie ma go w mapach (--map)"; return; fi
  IFS=$'\t' read -r w d <<<"$e"
  if [ "$DRY_RUN" = 1 ]; then
    hline="  #$n: [dry-run] pnpm handoff --keep-body$( [ -z "$stopka_file" ] || printf ' --stopka %s' "$(q "$stopka_file")") $(q "$w") $(q "$t") $(q "$d")"
    return
  fi
  err=$(mktemp "${TMPDIR:-/tmp}/after-merge.XXXXXX")
  if res=$(bash "$DIR/handoff.sh" --keep-body "${hopts[@]}" "$w" "$t" "$d" 2>"$err"); then hline="  #$n: $res"; else
    hrc=$?
    hline="  #$n: BŁĄD kod $hrc: $(grep . "$err" | head -n 1)"
  fi
  rm -f "$err"
}

# 0. G-NNN z nawiasu na końcu tytułu PR-a i z linii „Naprawia:” jego opisu (20.12: G tylko wspomniane w treści,
# np. „po #1932”, nie idą do archiwum; #1932 zarchiwizował tak G-1786).
auto="" skipped=()
if [ "${#gs[@]}" = 0 ] && [ -n "$registry" ] && [ "$AUTO_G" = 1 ]; then
  pj=$(timeout 60 gh api "repos/$repo/pulls/$pr" --jq '.title + "\n" + (.body // "")') ||
    stop 6 "gh api nie odczytał tytułu i opisu PR-a #$pr"
  text=$(sed -nE '1s/.*\(([^()]*)\)[[:space:]]*$/\1/p' <<<"$pj"; sed -n '2,$p' <<<"$pj" | grep -E '^[[:space:]]*Naprawia:' || true)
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
if [ "$rc" = 4 ] && [ "$REFRESH" = 1 ]; then
  # Main changed shared or sensitive files: main into this PR only now, when its merge needs it (19.12).
  title=$(timeout 60 gh api "repos/$repo/pulls/$pr" --jq .title) || stop 6 "gh api nie odczytał tytułu PR-a #$pr"
  refresh_one "$pr" "$title"
  out+=("after-merge: merge-pr kod 4, main do #$pr (--refresh); po zielonym CI ponów after-merge" "$hline")
  [ "$hrc" = 0 ] || stop 8 "handoff #$pr padł"
  stop 4 "PR #$pr nie scalony: dostał main, czeka na CI"
fi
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
  out+=("after-merge: rejestr: bez archiwum, PR #$pr nie ma G-NNN z docs/glitches.md w nawiasie tytułu ani w linii „Naprawia:”$auto")
fi
zrobione rejestr
# Strażnik zaległego statusu (20.12: #1903 zamykał pięć G, lista miała jedno, cztery wpisy wisiały 11 h): wpisy
# rejestru, których status zaczyna się od „w PR #<PR>” albo „w PR (#<PR>”, a nie poszły do archiwum. Status
# „częściowo …” z numerem PR-a jest dozwolony. Ostrzeżenie zaraz, kod 11 po pozostałych krokach.
stale_g=()
if [ -n "$registry" ] && [ -f "$registry/docs/glitches.md" ]; then
  mapfile -t stale_g < <(w_pr "$registry/docs/glitches.md" | awk -F'\t' -v pr="$pr" -v done=" ${gs[*]} " '$2 == pr && !index(done, " " $1 " ") { print $1 }')
fi
[ "${#stale_g[@]}" = 0 ] || echo "after-merge: ZALEGŁY STATUS po scaleniu #$pr: ${stale_g[*]} nadal „w PR #$pr” w docs/glitches.md; naprawione: rej.py g-archive <G> $pr i pnpm registry-commit, częściowo: status „częściowo …”" >&2

# 4. Dziennik nocy i dziennik stanu.
msg="Scalone #$pr"
if [ "${#gs[@]}" -gt 0 ]; then
  gl=$(printf '%s, ' "${gs[@]}")
  msg+=" (${gl%, })"
fi
if [ "$night_on" = 0 ]; then
  echo "after-merge: noc: pominięto (tryb nocny wyłączony)" >&2
elif [ "$DRY_RUN" = 1 ]; then
  out+=("after-merge: [dry-run] noc: pnpm night --log $(q "$msg")")
else
  bash "$DIR/night.sh" --log "$msg" >/dev/null || stop 9 "pnpm night --log padł (PR już scalony)"
  out+=("after-merge: noc: dopisano „$msg”")
fi
zrobione noc
if [ "$JOURNAL" = 1 ]; then
  sopts=()
  [ "$DRY_RUN" = 0 ] || sopts+=(--dry-run)
  sline=$(bash "$DIR/state.sh" "${sopts[@]}" --journal "$msg") || stop 9 "pnpm state --journal padł (PR już scalony)"
  out+=("after-merge: $sline")
fi
zrobione dziennik

# 5. Main do innych PR-ów tylko na żądanie (decyzja użytkownika 19.12, bez rozsyłki po scaleniu); informacja:
# otwarte PR-y, które dzielą pliki ze scalonym (main dostaną przy swoim scaleniu, gdy merge-pr da kod 4).
pr_files() {
  local page=1 f
  while :; do
    f=$(timeout 60 gh api "repos/$repo/pulls/$1/files?per_page=100&page=$page" --jq '.[].filename' </dev/null) || return 1
    [ -z "$f" ] || printf '%s\n' "$f"
    [ "$(grep -c . <<<"$f" || true)" -ge 100 ] || return 0
    page=$((page + 1))
  done
}
files=$(pr_files "$pr") || stop 6 "gh api nie odczytał plików PR-a #$pr"
open=$(timeout 60 gh api "repos/$repo/pulls?state=open&per_page=100" --jq '.[] | [(.number | tostring), .title] | @tsv') ||
  stop 6 "gh api nie odczytał otwartych PR-ów"
shared=()
while IFS=$'\t' read -r n t; do
  [ -n "$n" ] && [ "$n" != "$pr" ] || continue
  of=$(pr_files "$n") || stop 6 "gh api nie odczytał plików PR-a #$n"
  k=$(comm -12 <(sort -u <<<"$files") <(sort -u <<<"$of") | grep -c . || true)
  [ "$k" = 0 ] || shared+=("#$n ($k)")
done <<<"$open"
[ "${#shared[@]}" = 0 ] || out+=("after-merge: wspólne pliki ze scalonym #$pr: $(printf '%s, ' "${shared[@]}" | sed 's/, $//'); main dostaną przy swoim scaleniu (kod 4)")

failed=0 lines=()
if [ "${#refresh_prs[@]}" -gt 0 ]; then
  out+=("after-merge: main do ${#refresh_prs[@]} PR-ów z --refresh$( [ "$DRY_RUN" = 0 ] || printf ' ([dry-run] komendy)')")
  for n in "${refresh_prs[@]}"; do
    t=$(awk -F'\t' -v n="$n" '$1 == n { print "+" $2; exit }' <<<"$open")
    if [ -z "$t" ]; then failed=1; lines+=("  #$n: BŁĄD: PR nie jest otwarty"); continue; fi
    refresh_one "$n" "${t#+}"
    [ "$hrc" = 0 ] || failed=1
    lines+=("$hline")
  done
fi
zrobione "odświeżenie main"

# The handoff lines that fit beside $out and $1 more lines.
fit() {
  local room=$((LIMIT - ${#out[@]} - $1))
  if [ "${#lines[@]}" -gt "$room" ]; then
    out+=("${lines[@]:0:$((room - 1))}" "  … i jeszcze $((${#lines[@]} - room + 1))")
  else
    out+=("${lines[@]}")
  fi
}
[ "$failed" = 0 ] || { fit 0; stop 8 "handoff padł przy odświeżeniu (PR już scalony)"; }

# 6. Tablica: plan z rejestru, batche zapisów do plików.
bline=""
if [ "$BOARD" = 1 ]; then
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
  plan=$(python3 -I "$DIR/refresh-board.py" --registry "$registry" --state "$state" plan) || {
    fit 0
    stop 9 "pnpm board plan padł dla $registry (PR już scalony)"
  }
  first=${plan%%$'\n'*}
  if [[ "$first" = "tablica aktualna"* ]]; then
    bline="after-merge: ${pre}tablica$board_note aktualna, nic do zapisu$note"
  else
    bfiles=() i=0
    while IFS= read -r l; do
      case "$l" in
        "--- batch "*) i=$((i + 1)) ;;
        "["*) printf '%s\n' "$l" >"$dir/board-batch-$i.json"; bfiles+=("$dir/board-batch-$i.json") ;;
      esac
    done <<<"$plan"
    n=$(grep -oE '^[0-9]+' <<<"$first" || echo "?")
    bline="after-merge: ${pre}tablica$board_note: $n zapisów w ${#bfiles[@]} batch(ach): ${bfiles[*]}$note; po każdym udanym: pnpm board confirm"
  fi
fi
zrobione tablica

# 7. Testy powiązane na main po scaleniu (20.12: #1970 i #1963 zielone osobno, razem czerwony main po 40 min).
mline="" mrc=0
if [ "$MAIN_CHECK" = 1 ]; then
  if [ "$DRY_RUN" = 1 ]; then
    mline="after-merge: [dry-run] main-check: pnpm main-check <sha scalenia>"
  elif [[ "$line" =~ sha\ ([0-9a-f]{40}) ]]; then
    mline=$(bash "$DIR/main-check.sh" "${BASH_REMATCH[1]}") || mrc=$?
    mline="after-merge: ${mline:-main-check: kod $mrc bez linii wyniku}"
  else
    mline="after-merge: main-check: brak sha scalenia w linii merge-pr" mrc=1
  fi
  case "$mrc" in
    0) ;;
    12) echo "after-merge: MAIN CZERWONY po scaleniu #$pr: napraw main przed kolejnym scaleniem" >&2 ;;
    *) echo "after-merge: main-check bez wyniku po scaleniu #$pr (kod $mrc); ponów: pnpm main-check <sha>" >&2; mrc=13 ;;
  esac
fi
zrobione main-check

extra=0
[ -z "$bline" ] || extra=$((extra + 1))
[ -z "$mline" ] || extra=$((extra + 1))
fit "$extra"
[ -z "$bline" ] || out+=("$bline")
[ -z "$mline" ] || out+=("$mline")
printf '%s\n' "${out[@]}"
# A red main first: the stale status already went to stderr.
[ "$mrc" = 0 ] || exit "$mrc"
[ "${#stale_g[@]}" = 0 ] || exit 11
