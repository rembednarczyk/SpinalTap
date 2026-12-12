#!/usr/bin/env bash
# Atrapa `gh api` dla testu tools/orkiestracja: zapisuje każde wywołanie do $GH_STUB/log (JSON w linii)
# i odpowiada plikiem $GH_STUB/<klucz>.json przepuszczonym przez `jq -r <--jq>`, jak robi to gh.
# Klucze: list (GET pulls?head=), create (POST pulls), pr (GET pulls/<n>), checks (check-runs), merge (PUT merge).
# Plik $GH_STUB/<klucz>.fail: wywołanie pada z kodem 1.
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
  "POST "*/pulls) key=create ;;
  "GET "*/pulls/[0-9]*) key=pr ;;
  "GET "*/check-runs*) key=checks ;;
  "PUT "*/merge) key=merge ;;
  *) echo "atrapa gh: nieznane wywołanie $method $ep" >&2; exit 1 ;;
esac
[ ! -e "$GH_STUB/$key.fail" ] || { echo "atrapa gh: $key pada" >&2; exit 1; }
json="$GH_STUB/$key.json"
[ -e "$json" ] || [ "$key" != list ] || echo '[]' >"$json"
[ -e "$json" ] || { echo "atrapa gh: brak $json" >&2; exit 1; }
if [ -n "$expr" ]; then jq -r "$expr" <"$json"; else cat "$json"; fi
