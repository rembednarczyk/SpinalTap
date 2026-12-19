#!/usr/bin/env bash
# Plik stanu orkiestratora bez ręcznych podmian (zmiana 19.12): linie „- PR-y (…)” i „- Agenci (…)”, dziennik stanu,
# lista wstrzymanych PR-ów (--hold/--release, po NIE PRZYJĘTE weryfikatora). Opis: --help. Stan leży poza repo;
# ścieżki jako flagi albo zmienne z domyślnymi wartościami.
set -euo pipefail
NAZWA=state
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

pomoc() {
  cat <<'EOF'
pnpm state: podmienia w pliku stanu orkiestratora linie „- PR-y (…)” i „- Agenci (…)”, dopisuje do dziennika stanu
i prowadzi listę wstrzymanych PR-ów (--hold/--release).
Składnia: pnpm state [--file <plik>] [--journal-file <plik>] [--holds-file <plik>] [--dry-run] [--prs "<tekst>"]
          [--agents "<tekst>"] [--journal "<tekst>"] [--hold <PR> "<powód>"] [--release <PR>]
Wejście:  plik stanu (--file albo ORKIESTRACJA_STAN, /root/.claude/stan-orkiestratora.md) z liniami zaczynającymi
          się od „- PR-y (” i „- Agenci (”; dziennik (--journal-file albo ORKIESTRACJA_DZIENNIK,
          /root/.claude/stan-orkiestratora-dziennik.md); lista wstrzymanych PR-ów (--holds-file albo
          ORKIESTRACJA_WSTRZYMANE, /root/.claude/wstrzymane-pr.txt; linie „PR|powód|data”, brak pliku to pusta
          lista). Co najmniej jedna z --prs, --agents, --journal, --hold, --release.
Wyjście:  --prs i --agents: pierwsza taka linia staje się „- PR-y (DD.MM HH:MM UTC): <tekst>” (Agenci tak samo),
          reszta pliku bez zmian; --journal dopisuje „- DD.MM HH:MM <tekst>” na końcu dziennika. Jedna linia
          na zmianę na stdout; --dry-run tylko ją wypisuje, plików nie rusza. --hold (po NIE PRZYJĘTE) wpisuje
          albo podmienia „<PR>|<powód>|DD.MM HH:MM UTC”: round go nie poda do scalenia, merge-pr i after-merge
          odmówią (kod 10); --release go zdejmuje (handoff robi to sam po pushu), brak wpisu to tylko uwaga.
Kody:     0 gotowe, 2 zły argument, brak pliku albo brak linii do podmiany.
EOF
}

zly() {
  echo "state: $1 (pnpm state --help)" >&2
  exit 2
}

file=${ORKIESTRACJA_STAN:-/root/.claude/stan-orkiestratora.md}
journal_file=${ORKIESTRACJA_DZIENNIK:-/root/.claude/stan-orkiestratora-dziennik.md}
DRY_RUN=0 prs="" agents="" journal="" set_prs=0 set_agents=0 set_journal=0 hold="" hold_why="" release=""
while [ $# -gt 0 ]; do
  case "$1" in
    -h | --help) pomoc; exit 0 ;;
    --dry-run) DRY_RUN=1 ;;
    --file) [ -n "${2:-}" ] || zly "--file wymaga pliku"; file=$2; shift ;;
    --journal-file) [ -n "${2:-}" ] || zly "--journal-file wymaga pliku"; journal_file=$2; shift ;;
    --prs) [ -n "${2:-}" ] || zly "--prs wymaga tekstu"; prs=$2; set_prs=1; shift ;;
    --agents) [ -n "${2:-}" ] || zly "--agents wymaga tekstu"; agents=$2; set_agents=1; shift ;;
    --journal) [ -n "${2:-}" ] || zly "--journal wymaga tekstu"; journal=$2; set_journal=1; shift ;;
    --holds-file) [ -n "${2:-}" ] || zly "--holds-file wymaga pliku"; export ORKIESTRACJA_WSTRZYMANE=$2; shift ;;
    --hold)
      [[ "${2:-}" =~ ^#?[0-9]+$ ]] || zly "--hold wymaga numeru PR-a"
      [ -n "$(printf '%s' "${3:-}" | tr -d '[:space:]')" ] || zly "--hold <PR> wymaga powodu"
      hold=${2#\#} hold_why=$3; shift 2 ;;
    --release) [[ "${2:-}" =~ ^#?[0-9]+$ ]] || zly "--release wymaga numeru PR-a"; release=${2#\#}; shift ;;
    *) zly "nieznany argument $1" ;;
  esac
  shift
done
[ $((set_prs + set_agents + set_journal)) -gt 0 ] || [ -n "$hold$release" ] || zly "podaj --prs, --agents, --journal, --hold albo --release"
[ -z "$hold" ] || [ "$hold" != "$release" ] || zly "--hold i --release tego samego PR-a"
now=$(date -u '+%d.%m %H:%M')
pre=""
[ "$DRY_RUN" = 0 ] || pre="[dry-run] "

# Replaces the first line starting with "- $1 (" in $file by "- $1 (<now> UTC): $2"; all checks before any write.
lines=()
if [ "$set_prs" = 1 ] || [ "$set_agents" = 1 ]; then
  [ -f "$file" ] || zly "brak pliku stanu $file"
  for k in PR-y Agenci; do
    { [ "$k" = PR-y ] && [ "$set_prs" = 1 ]; } || { [ "$k" = Agenci ] && [ "$set_agents" = 1 ]; } || continue
    grep -q "^- $k (" "$file" || zly "w $file nie ma linii „- $k (…”"
  done
  tmp=$(mktemp "${TMPDIR:-/tmp}/state.XXXXXX")
  STAN_PRS=$prs STAN_AGENTS=$agents awk -v now="$now" -v p="$set_prs" -v a="$set_agents" '
    p == 1 && !dp && index($0, "- PR-y (") == 1 { print "- PR-y (" now " UTC): " ENVIRON["STAN_PRS"]; dp = 1; next }
    a == 1 && !da && index($0, "- Agenci (") == 1 { print "- Agenci (" now " UTC): " ENVIRON["STAN_AGENTS"]; da = 1; next }
    { print }' "$file" >"$tmp"
  [ "$set_prs" = 0 ] || lines+=("state: ${pre}$file: - PR-y ($now UTC): ${prs:0:120}")
  [ "$set_agents" = 0 ] || lines+=("state: ${pre}$file: - Agenci ($now UTC): ${agents:0:120}")
  if [ "$DRY_RUN" = 0 ]; then cat "$tmp" >"$file"; fi
  rm -f "$tmp"
fi
if [ "$set_journal" = 1 ]; then
  [ -f "$journal_file" ] || zly "brak dziennika $journal_file"
  if [ "$DRY_RUN" = 0 ]; then
    [ ! -s "$journal_file" ] || [ -z "$(tail -c 1 "$journal_file")" ] || printf '\n' >>"$journal_file"
    printf -- '- %s %s\n' "$now" "$journal" >>"$journal_file"
  fi
  lines+=("state: ${pre}$journal_file += - $now ${journal:0:120}")
fi
holds=$(wstrzymane_plik)
if [ -n "$hold" ]; then
  # One line per PR: a second --hold replaces the reason; „|” and line breaks of the reason would break the format.
  why=$(printf '%s' "$hold_why" | tr '|\n\r' '/  ')
  if [ "$DRY_RUN" = 0 ]; then
    wstrzymanie_zdejmij "$hold" || true
    [ ! -s "$holds" ] || [ -z "$(tail -c 1 "$holds")" ] || printf '\n' >>"$holds"
    printf '%s|%s|%s UTC\n' "$hold" "$why" "$now" >>"$holds"
  fi
  lines+=("state: ${pre}$holds += $hold|${why:0:120}|$now UTC")
fi
if [ -n "$release" ]; then
  if [ "$DRY_RUN" = 1 ]; then
    if wstrzymanie "$release" >/dev/null; then lines+=("state: ${pre}$holds -= #$release"); else lines+=("state: ${pre}#$release nie był wstrzymany ($holds)"); fi
  elif wstrzymanie_zdejmij "$release"; then lines+=("state: $holds -= #$release")
  else lines+=("state: #$release nie był wstrzymany ($holds)")
  fi
fi
printf '%s\n' "${lines[@]}"
