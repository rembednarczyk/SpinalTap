#!/bin/bash
# v3-run.sh <drzewo> <test> <wyjscie> <castA> <castB> [env...]
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/$1; t=$2; o=$3; a=$4; b=$5; shift 5; rm -f $S/$o
export VITEST_MAX_WORKERS=1 "$@"
V_OUT=$S/$o V_CAST=$a timeout 890 npx vitest run packages/engine/test/$t.test.ts > $S/$o.a.log 2>&1 & p=$!
if [ -n "$b" ]; then V_OUT=$S/$o V_CAST=$b timeout 890 npx vitest run packages/engine/test/$t.test.ts > $S/$o.b.log 2>&1 & q=$!; wait $q; fi
wait $p; echo koniec $?
