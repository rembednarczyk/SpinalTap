#!/usr/bin/env bash
# Atrapa `gh api` dla testu tools/orkiestracja: zapisuje każde wywołanie do $GH_STUB/log (JSON w linii)
# i odpowiada plikiem $GH_STUB/<klucz>.json przepuszczonym przez `jq -r <--jq>`, jak robi to gh.
# Klucze: list (GET pulls?head=), open (GET pulls?state=open), closed (GET pulls?state=closed; strona p > 1: pusta lista), create (POST pulls), pr (GET pulls/<n>),
# patch (PATCH pulls/<n>; bez patch.json odpowiada {"number": <n>}),
# checks (check-runs), merge (PUT merge), files (GET pulls/<n>/files, files-<n>.json przed files.json; strona p > 1: pusta lista), logs (GET actions/jobs/<id>/logs, plik logs-<id>.txt bez --jq),
# refs (GET git/matching-refs/…; bez refs.json: pusta lista), dla list najpierw list-<gałąź z „/” jako „_”>.json,
# runs (GET actions/workflows/<plik>/runs), runjobs (GET actions/runs/<id>/jobs), run (run-<id>.json), job (job-<id>.json).
# Plik $GH_STUB/<klucz>.fail: wywołanie pada z kodem 1; <klucz>.delay: odpowiedź po tylu sekundach. Odpowiedź szczegółowa przed ogólną: pr-<n>.json,
# dla check-runs strona 1 z checks-<sha>.json, checks.poll<k>.json (k-te odpytanie, licznik w checks.polls)
# albo checks.json; strona p > 1 z checks.page<p>.json, bez niego pusta lista.
set -euo pipefail
orig=("$@")
[ "${1:-}" = api ] || { echo "atrapa gh: tylko gh api (dostała: $*)" >&2; exit 1; }
shift
method="" expr="" ep="" fields=0
while [ $# -gt 0 ]; do
  case "$1" in
    -X) method=$2; shift ;;
    --jq) expr=$2; shift ;;
    -f | -F)
      fields=1
      case "$2" in body=@*) cat -- "${2#body=@}" >"$GH_STUB/body.txt" ;; esac
      shift ;;
    --paginate) ;;
    -*) echo "atrapa gh: nieznana opcja $1" >&2; exit 1 ;;
    *) ep=$1 ;;
  esac
  shift
done
[ -n "$method" ] || { [ "$fields" = 1 ] && method=POST || method=GET; }
printf '%s\0' "${orig[@]}" | jq -Rsc --arg m "$method" --arg ep "$ep" '{m: $m, ep: $ep, a: (split("\u0000") | .[:-1])}' >>"$GH_STUB/log"
case "$method $ep" in
  "GET "*/pulls\?head=*) key=list ;;
  "GET "*/pulls\?state=open*) key=open ;;
  "GET "*/pulls\?state=closed*) key=closed ;;
  "GET "*/git/matching-refs/*) key=refs ;;
  "GET "*/actions/jobs/*/logs) key=logs ;;
  "GET "*/actions/jobs/[0-9]*) key=job ;;
  "GET "*/actions/workflows/*/runs*) key=runs ;;
  "GET "*/actions/runs/[0-9]*/jobs*) key=runjobs ;;
  "GET "*/actions/runs/[0-9]*) key=run ;;
  "POST "*/pulls) key=create ;;
  "GET "*/pulls/[0-9]*/files*) key=files ;;
  "GET "*/pulls/[0-9]*) key=pr ;;
  "GET "*/check-runs*) key=checks ;;
  "PUT "*/merge) key=merge ;;
  "PATCH "*/pulls/[0-9]*) key=patch ;;
  *) echo "atrapa gh: nieznane wywołanie $method $ep" >&2; exit 1 ;;
esac
[ ! -e "$GH_STUB/$key.fail" ] || { echo "atrapa gh: $key pada" >&2; exit 1; }
[ ! -e "$GH_STUB/$key.delay" ] || sleep "$(cat "$GH_STUB/$key.delay")"
json="$GH_STUB/$key.json"
case "$key" in
  list)
    ref=${ep#*head=*:}; ref=${ref%%&*}
    [ ! -e "$GH_STUB/list-${ref//\//_}.json" ] || json="$GH_STUB/list-${ref//\//_}.json" ;;
  logs)
    id=${ep%/logs}; id=${id##*/}
    [ -e "$GH_STUB/logs-$id.txt" ] || { echo "atrapa gh: brak logu $id" >&2; exit 1; }
    cat "$GH_STUB/logs-$id.txt"
    exit 0 ;;
  closed) [[ ! "$ep" =~ [?\&]page=([2-9]|[1-9][0-9]) ]] || { echo '[]' | jq -r "$expr"; exit 0; } ;;
  files)
    [[ ! "$ep" =~ [?\&]page=([2-9]|[1-9][0-9]) ]] || { echo '[]' | jq -r "$expr"; exit 0; }
    n=${ep%/files*}; n=${n##*/}
    [ ! -e "$GH_STUB/files-$n.json" ] || json="$GH_STUB/files-$n.json" ;;
  pr) [ ! -e "$GH_STUB/pr-${ep##*/}.json" ] || json="$GH_STUB/pr-${ep##*/}.json" ;;
  job | run) json="$GH_STUB/$key-${ep##*/}.json" ;;
  runjobs) id=${ep%/jobs*}; json="$GH_STUB/runjobs-${id##*/}.json" ;;
  checks)
    page=1
    [[ "$ep" =~ [?\&]page=([0-9]+) ]] && page=${BASH_REMATCH[1]}
    sha=${ep%/check-runs*}; sha=${sha##*/}
    if [ "$page" -gt 1 ]; then
      json="$GH_STUB/checks.page$page.json"
      [ -e "$json" ] || { echo '{"check_runs":[]}' | jq -r "$expr"; exit 0; }
    else
      k=$(($(cat "$GH_STUB/checks.polls" 2>/dev/null || echo 0) + 1))
      echo "$k" >"$GH_STUB/checks.polls"
      if [ -e "$GH_STUB/checks-$sha.json" ]; then json="$GH_STUB/checks-$sha.json"
      elif [ -e "$GH_STUB/checks.poll$k.json" ]; then json="$GH_STUB/checks.poll$k.json"
      fi
    fi ;;
esac
[ -e "$json" ] || [ "$key" != list ] || echo '[]' >"$json"
[ -e "$json" ] || [ "$key" != refs ] || { echo '[]' | jq -r "$expr"; exit 0; }
[ -e "$json" ] || [ "$key" != patch ] || { echo "{\"number\": ${ep##*/}}" | jq -r "$expr"; exit 0; }
[ -e "$json" ] || { echo "atrapa gh: brak $json" >&2; exit 1; }
if [ -n "$expr" ]; then jq -r "$expr" <"$json"; else cat "$json"; fi
