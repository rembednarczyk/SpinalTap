#!/usr/bin/env bash
# Local e2e runner for people and agents (ADR-0046).
# - One Playwright run per machine at a time: a second run waits for the lock instead of
#   competing for the CPU (four parallel SwiftShader runs pushed the load to 20 and turned
#   every test into a timeout or a "Target crashed").
# - Each checkout gets its own preview port, so worktrees never reuse each other's server.
# - Needs explicit spec files; the full suite is CI's job (pass --all to run it anyway).
# - `--out <katalog>` (ADR-0122 P17): the whole output to <katalog>/e2e.log, and after the run a
#   summary (spec, result, time, retries; commit, port, load at the start and the end) in
#   <katalog>/e2e.txt and e2e.json, from Playwright's JSON report (`tools/czekaj/src/e2e-cli.ts`).
#   `--bg` with it starts the run apart in a slot of `tools/heavy.sh` and returns at once; one
#   `pnpm czekaj <katalog>/e2e.json` waits for the summary. Without `--out` nothing changes.
# - Refuses a packages/app/dist older than the code (G-1749, `tools/czekaj/src/dist.ts`): the
#   preview, a fresh one or one left on the port, serves whatever dist holds. CI builds dist right
#   before `pnpm test:e2e` and does not call this script.
set -euo pipefail

cd "$(dirname "$0")/.."

usage() {
  cat <<'EOF'
Uruchamia wybrane specy e2e (Playwright) z własnym portem podglądu i zamkiem jednego biegu na maszynę.

Składnia: pnpm e2e e2e/<spec>.spec.ts [...] [argumenty Playwrighta] | --all [...]
          pnpm e2e --bg --out <katalog> e2e/<spec>.spec.ts [...]

Wejście: pliki speców (bez nich błąd; pełny zestaw to --all, zwykle robota CI); E2E_PORT wymusza port.
  --out <katalog>  pełny log do <katalog>/e2e.log, po biegu podsumowanie <katalog>/e2e.txt i e2e.json
                   (spec, wynik, czas, ponowienia; commit, port, load na starcie i końcu)
  --bg             (z --out) bieg w tle w miejscu zamka tools/heavy.sh, powrót od razu;
                   na wynik czeka jedno `pnpm czekaj <katalog>/e2e.json` (ogon to tabela z e2e.txt)

Wyjście: bez --out wyjście Playwrighta; z --out tabela podsumowania na stdout, werdykt w ostatniej linii.

Kody: kod Playwrighta (0 zielone, 1 padnięte testy); 2 zły argument; 3 E2E_PORT zajęty przez cudzy serwer;
  4 packages/app/dist starszy niż kod albo brak go (najpierw pnpm build); z --bg 0, gdy bieg ruszył (wynik w e2e.json).
EOF
}

out="" bg=0 rest=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --help | -h) usage; exit 0 ;;
    --out)
      [[ $# -ge 2 && -n "$2" ]] || { echo "e2e: --out needs a directory" >&2; exit 2; }
      out="$2"; shift 2 ;;
    --bg) bg=1; shift ;;
    *) rest+=("$1"); shift ;;
  esac
done
if [[ ${#rest[@]} -eq 0 ]]; then
  usage >&2
  exit 2
fi
if [[ -n "$out" ]]; then
  mkdir -p "$out"
  out="$(cd "$out" && pwd)"
fi

if [[ $bg -eq 1 ]]; then
  [[ -n "$out" ]] || { echo "e2e: --bg needs --out <katalog>" >&2; exit 2; }
  # At once, not after the wait for a slot; the run in the background asks again.
  node tools/czekaj/src/dist.ts || exit 4
  rm -f "$out/e2e.json" "$out/e2e.txt" "$out/playwright.json"
  echo "e2e: w tle od $(date +%T), czeka na miejsce zamka tools/heavy.sh" > "$out/e2e.log"
  # A slot of its own: `seki-heavy pnpm e2e --bg` would free the caller's slot when it returns.
  E2E_LOG_READY=1 setsid nohup env -u SEKI_HEAVY_SLOT bash tools/heavy.sh bash tools/e2e.sh --out "$out" "${rest[@]}" \
    > /dev/null 2>&1 < /dev/null &
  echo "e2e: w tle (pid $!), log $out/e2e.log; wynik: pnpm czekaj $out/e2e.json"
  exit 0
fi

if [[ -n "$out" ]]; then
  rm -f "$out/e2e.json" "$out/e2e.txt" "$out/playwright.json"
  [[ -n "${E2E_LOG_READY:-}" ]] || : > "$out/e2e.log"
  exec 3>&1 >> "$out/e2e.log" 2>&1
  # The summary on every exit (also a port held by someone else or a run cut short), so that
  # `pnpm czekaj <katalog>/e2e.json` always gets its file; the exit code stays the run's.
  t0="$(date +%s)" load0="?"
  summary() {
    local rc=$?
    node tools/czekaj/src/e2e-cli.ts --out "$out" --kod "$rc" --port "${E2E_PORT:-?}" \
      --commit "$(git rev-parse --short HEAD 2>/dev/null || echo ?)" --load-start "$load0" --start "$t0" -- "${rest[@]}" > /dev/null
    cat "$out/e2e.txt" >&3
    exit "$rc"
  }
  trap summary EXIT
fi

node tools/czekaj/src/dist.ts || exit 4

args=("${rest[@]}")
if [[ "${args[0]}" == "--all" ]]; then
  args=("${args[@]:1}")
fi

# A stable port per checkout, 4200-4799. Playwright reuses whatever already listens there
# (`reuseExistingServer`), so a preview left by another checkout would be measured instead
# of this one: a port held by someone else's server moves on to the next one.
own_app="$PWD/packages/app"
listener_dir() {
  local pid
  pid=$(lsof -t -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | head -n1 || true)
  [[ -z "$pid" ]] && return 1
  readlink "/proc/$pid/cwd" 2>/dev/null || echo "?"
}
if [[ -z "${E2E_PORT:-}" ]]; then
  sum=$(printf '%s' "$PWD" | cksum | cut -d' ' -f1)
  port=$((4200 + sum % 600))
  for _ in $(seq 1 50); do
    if ! dir=$(listener_dir "$port") || [[ "$dir" == "$own_app" ]]; then break; fi
    echo "e2e: port $port is held by $dir, trying the next one" >&2
    port=$((port + 1))
  done
  export E2E_PORT="$port"
elif dir=$(listener_dir "$E2E_PORT") && [[ "$dir" != "$own_app" ]]; then
  echo "e2e: E2E_PORT=$E2E_PORT is held by a server of $dir, not of this checkout" >&2
  exit 3
fi

lock="${TMPDIR:-/tmp}/seki-e2e.lock"
exec 9>"$lock"
if ! flock -n 9; then
  echo "e2e: another run holds $lock, waiting for it..." >&2
  flock 9
fi

load0="$(cut -d' ' -f1 /proc/loadavg 2>/dev/null || echo ?)"
echo "e2e: port $E2E_PORT, load $load0" >&2
if [[ -z "$out" ]]; then
  exec pnpm exec playwright test "${args[@]}"
fi

# The JSON report feeds the summary (trap above); list keeps the log readable, html stays where it was.
t0="$(date +%s)"
PLAYWRIGHT_JSON_OUTPUT_FILE="$out/playwright.json" PLAYWRIGHT_HTML_OPEN=never PLAYWRIGHT_HTML_OUTPUT_DIR=reports/playwright \
  pnpm exec playwright test --reporter=list,json,html "${args[@]}"
