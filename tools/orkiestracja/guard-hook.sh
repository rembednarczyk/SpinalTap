#!/usr/bin/env bash
# Hook PreToolUse (Bash) z .claude/settings.json: strażnik wtop orkiestratora (decyzja użytkownika 19.12).
#  - komenda woła kopię skryptu ze scratchpadu (`orkiestracja-kopia/`, `oddaj-wiele.sh`, `scal.sh` albo `oddaj.sh`
#    ze ścieżką scratchpadu) → odmowa (permissionDecision deny) z poleceniem `pnpm …`, którego użyć; tylko gdy obok
#    leży round.sh (po scaleniu PR-a z poleceniami w repo, wcześniej przepuszcza);
#  - komenda zaczyna się od `pnpm round|after-merge|handoff|merge-pr`, a checkout z pola `cwd` jest za lokalnym
#    refem origin/main (bez fetch) → systemMessage z ostrzeżeniem, bez blokady;
#  - `pkill` albo `killall` jako polecenie (na początku, po ; & | ( ` albo nowej linii, też z sudo) → odmowa
#    zawsze, bez warunku round.sh (20.12, incydent G-1699: pkill -f jednego agenta zabił dowód innego).
# Wejście: JSON hooka na stdin (`tool_input.command`, `cwd`). Fail open: każdy błąd (brak jq, zły JSON, brak git)
# kończy się kodem 0 bez wyjścia, czyli przepuszczeniem. Szybki: jq i najwyżej jedno `git rev-list`.
set -u
input=$(cat) || exit 0
command -v jq >/dev/null 2>&1 || exit 0
cmd=$(jq -r '.tool_input.command // empty' <<<"$input" 2>/dev/null) || exit 0
[ -n "$cmd" ] || exit 0
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" 2>/dev/null && pwd) || exit 0

deny() {
  jq -cn --arg r "$1" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: $r}}'
  exit 0
}

kill_re=$'(^|[;&|(`\n])[[:space:]]*(sudo[[:space:]]+)?(pkill|killall)([[:space:]]|$)'
if [[ "$cmd" =~ $kill_re ]]; then
  deny "Zabijanie procesów po wzorcu (pkill, killall) jest zablokowane (20.12, incydent G-1699: pkill -f jednego agenta zabił dowód innego; maszynę dzieli kilku agentów). Zatrzymuj tylko własne, zapisane PID-y: kill <PID>."
fi

if [ -f "$here/round.sh" ]; then
  case "$cmd" in
    *orkiestracja-kopia/*) deny "Kopie skryptów w scratchpadzie są wycofane (19.12): pnpm handoff zamiast oddaj.sh, pnpm after-merge zamiast scal.sh, pnpm round na przegląd (docs/agenci-kroki/orkiestracja.md)." ;;
    *oddaj-wiele.sh*) deny "oddaj-wiele.sh wycofany (19.12): main do PR-a tylko przy kodzie 4 merge-pr, przez pnpm after-merge --refresh albo --refresh=<PR,PR…> (docs/agenci-kroki/orkiestracja.md)." ;;
  esac
  if [[ "$cmd" == *scratchpad/* ]] && [[ "$cmd" =~ (^|[/[:space:]])(scal|oddaj)\.sh([[:space:]]|$) ]]; then
    case "${BASH_REMATCH[2]}" in
      scal) deny "Kopia scal.sh ze scratchpadu wycofana (19.12): pnpm after-merge (woła merge-pr; docs/agenci-kroki/orkiestracja.md)." ;;
      *) deny "Kopia oddaj.sh ze scratchpadu wycofana (19.12): pnpm handoff (docs/agenci-kroki/orkiestracja.md)." ;;
    esac
  fi
fi

if [[ "$cmd" =~ ^[[:space:]]*pnpm[[:space:]]+(-s[[:space:]]+)?(round|after-merge|handoff|merge-pr)([[:space:]]|$) ]]; then
  tool=${BASH_REMATCH[2]}
  cwd=$(jq -r '.cwd // empty' <<<"$input" 2>/dev/null) || exit 0
  [ -n "$cwd" ] && [ -d "$cwd" ] || exit 0
  behind=$(git -C "$cwd" rev-list --count HEAD..refs/remotes/origin/main 2>/dev/null) || exit 0
  if [ "${behind:-0}" -gt 0 ]; then
    jq -cn --arg m "Uwaga: checkout $cwd jest $behind commitów za origin/main (lokalny ref, bez fetch); pnpm $tool działa na starych skryptach. Najpierw git fetch i aktualizacja checkoutu." '{systemMessage: $m}'
  fi
fi
exit 0
