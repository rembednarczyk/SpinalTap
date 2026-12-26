export VARS="$4"
VITEST_MAX_WORKERS=1 bash $O/p.sh $1 "$2" "$3" >/dev/null 2>&1
