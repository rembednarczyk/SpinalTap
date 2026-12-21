#!/usr/bin/env bash
# Tryb nocny orkiestratora (polecenie użytkownika 19.12); przeniesiony z gałęzi rejestru (rejestr-1374) do main.
#
#   pnpm night --night [--agents N]   włącza tryb
#   pnpm night --log "tekst"          dopisuje zdarzenie do dziennika nocy
#   pnpm night --status               pokazuje, czy tryb działa
#   pnpm night --off                  wyłącza tryb i wypisuje dziennik nocy do podsumowania
#
# Działa przez plik stanu orkiestratora, który hook SessionStart wstrzykuje po /clear
# i kompakcji: --night wstawia na jego początek blok z zasadami nocy, --off go zdejmuje.
# Dziennik nocy trzyma decyzje podjęte bez pytania i wszystko, co trafi do podsumowania.
# Stan poza repo: --state <plik> albo NIGHT_STATE (/root/.claude/stan-orkiestratora.md),
# --journal <plik> albo NIGHT_LOG (/root/.claude/noc-dziennik.md).
set -euo pipefail

pomoc() {
  cat <<'EOF'
pnpm night: tryb nocny orkiestratora (19.12): blok zasad nocy w pliku stanu i dziennik nocy do podsumowania.
Składnia: pnpm night [--state <plik>] [--journal <plik>] --night [--agents N] | --log "<tekst>" | --status | --off
Wejście:  plik stanu orkiestratora (--state albo NIGHT_STATE, /root/.claude/stan-orkiestratora.md) i dziennik
          nocy (--journal albo NIGHT_LOG, /root/.claude/noc-dziennik.md); oba poza repo.
Wyjście:  --night wstawia blok <!-- TRYB-NOCNY --> po pierwszej linii stanu (z linią o tablicy kanban; pnpm
          after-merge przy włączonym trybie sam bierze --board) i zaczyna dziennik; --log dopisuje
          „- <czas UTC> <tekst>”; --status: „night: włączony” albo „night: wyłączony”; --off zdejmuje blok,
          wypisuje dziennik i przenosi go do <dziennik>-<data>.md.
Kody:     0 gotowe, 1 --log przy wyłączonym trybie, 2 zły argument albo brak pliku stanu.
EOF
}

STATE="${NIGHT_STATE:-/root/.claude/stan-orkiestratora.md}"
LOG="${NIGHT_LOG:-/root/.claude/noc-dziennik.md}"
while [ $# -gt 0 ]; do
  case "$1" in
    -h | --help) pomoc; exit 0 ;;
    --state) [ -n "${2:-}" ] || { echo "night: --state wymaga pliku" >&2; exit 2; }; STATE=$2; shift 2 ;;
    --journal) [ -n "${2:-}" ] || { echo "night: --journal wymaga pliku" >&2; exit 2; }; LOG=$2; shift 2 ;;
    *) break ;;
  esac
done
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
    echo "- Tablica kanban: after-merge zawsze z --board; po nowych glitchach pnpm board plan/confirm, najwyżej raz na rundę."
    echo "- Każde ważne zdarzenie (scalenie, werdykt, decyzja, nowy glitch) dopisz: pnpm night --log \"…\" (scalenie dopisuje pnpm after-merge)."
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
  *) echo "night: nieznany argument ${1:-(brak)} (pnpm night --help)" >&2; exit 2 ;;
esac
