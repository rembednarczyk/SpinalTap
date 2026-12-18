#!/usr/bin/env bash
# Tryb nocny orkiestratora (polecenie użytkownika 19.12).
#
#   bash tools/orkiestracja/night.sh --night [--agents N]   włącza tryb
#   bash tools/orkiestracja/night.sh --log "tekst"          dopisuje zdarzenie do dziennika nocy
#   bash tools/orkiestracja/night.sh --status               pokazuje, czy tryb działa
#   bash tools/orkiestracja/night.sh --off                  wyłącza tryb i wypisuje dziennik nocy do podsumowania
#
# Działa przez plik stanu orkiestratora, który hook SessionStart wstrzykuje po /clear
# i kompakcji: --night wstawia na jego początek blok z zasadami nocy, --off go zdejmuje.
# Dziennik nocy trzyma decyzje podjęte bez pytania i wszystko, co trafi do podsumowania.
#
# Ścieżki można zmienić zmiennymi: NIGHT_STATE (plik stanu), NIGHT_LOG (dziennik nocy).
set -euo pipefail

STATE="${NIGHT_STATE:-/root/.claude/stan-orkiestratora.md}"
LOG="${NIGHT_LOG:-/root/.claude/noc-dziennik.md}"
BEGIN='<!-- TRYB-NOCNY -->'
END='<!-- /TRYB-NOCNY -->'

now() { date -u '+%Y-%m-%d %H:%M UTC'; }
active() { [[ -f "$STATE" ]] && grep -qF "$BEGIN" "$STATE"; }

strip_block() {
  local tmp
  tmp="$(mktemp)"
  awk -v b="$BEGIN" -v e="$END" '$0==b{skip=1;next} $0==e{skip=0;next} !skip' "$STATE" >"$tmp"
  cat "$tmp" >"$STATE"
  rm -f "$tmp"
}

night_on() {
  local agents="$1" since tmp
  [[ -f "$STATE" ]] || { echo "night: brak pliku stanu $STATE" >&2; exit 2; }
  active && strip_block
  since="$(now)"
  tmp="$(mktemp)"
  {
    head -n 1 "$STATE"
    echo "$BEGIN"
    echo "## TRYB NOCNY (od $since, włączył użytkownik)"
    echo "- Najwyżej $agents agentów z ciężkimi przebiegami naraz (jeden stale na Lublinie)."
    echo "- Pytania: bez AskUserQuestion. Wybierz opcję rekomendowaną, zapisz ją w docs/decyzje.md z dopiskiem „tryb nocny” i w dzienniku nocy (--log)."
    echo "- Informacja zwrotna do użytkownika ograniczona: najwyżej jedna-dwie linie na rundę, bez tabel."
    echo "- Złoty hash i budżety tylko według zgód sprzed nocy; reszta zasad bez zmian."
    echo "- Każde ważne zdarzenie (scalenie, werdykt, decyzja, nowy glitch) dopisz: bash tools/orkiestracja/night.sh --log \"…\"."
    echo "- Po zdjęciu trybu (--off) napisz użytkownikowi podsumowanie z dziennika nocy $LOG."
    echo "$END"
    tail -n +2 "$STATE"
  } >"$tmp"
  cat "$tmp" >"$STATE"
  rm -f "$tmp"
  if [[ ! -s "$LOG" ]] || ! grep -q '^# Dziennik nocy' "$LOG"; then
    printf '# Dziennik nocy (od %s)\n\n' "$since" >"$LOG"
  fi
  echo "- $since tryb nocny włączony (agenci: $agents)" >>"$LOG"
  echo "night: tryb nocny włączony od $since, dziennik $LOG"
}

night_off() {
  if ! active; then echo "night: tryb nocny nie jest włączony"; exit 0; fi
  strip_block
  echo "- $(now) tryb nocny wyłączony" >>"$LOG"
  echo "night: tryb nocny wyłączony. Dziennik do podsumowania:"
  echo
  cat "$LOG"
  mv "$LOG" "${LOG%.md}-$(date -u '+%Y%m%d-%H%M').md"
}

case "${1:-}" in
  --night)
    agents=3
    if [[ "${2:-}" == "--agents" ]]; then agents="${3:?night: --agents wymaga liczby}"; fi
    night_on "$agents" ;;
  --off) night_off ;;
  --log)
    active || { echo "night: tryb nocny nie jest włączony, nic nie dopisano" >&2; exit 1; }
    echo "- $(now) ${2:?night: --log wymaga tekstu}" >>"$LOG" ;;
  --status)
    if active; then echo "night: włączony"; grep -m1 '^## TRYB NOCNY' "$STATE"; wc -l <"$LOG" | sed 's/^/night: linii w dzienniku: /'; else echo "night: wyłączony"; fi ;;
  *) sed -n '2,8p' "$0"; exit 2 ;;
esac
