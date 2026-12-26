#!/bin/bash
# użycie: v-rece-run.sh <drzewo> <plik.jsonl> <castA> <castB> <pozy> [ziarno]
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/$1; rm -f $S/$2
export V_OUT=$S/$2 V_WHAT=$5 V_SEED=${6:-1} VITEST_MAX_WORKERS=1
V_CAST=$3 npx vitest run packages/engine/test/v-rece-pomiar.test.ts > $S/$2.a.log 2>&1 & a=$!
V_CAST=$4 npx vitest run packages/engine/test/v-rece-pomiar.test.ts > $S/$2.b.log 2>&1 & b=$!
wait $a; ra=$?; wait $b; rb=$?; echo "koniec $ra $rb"
