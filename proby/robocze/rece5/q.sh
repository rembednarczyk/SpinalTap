#!/bin/bash
# q.sh <wersja> <kto> <P-json> <out>
S=/tmp/claude-0/s/999399459739/scratchpad/rece5; cd $S/$1; export Q_WHO=$2 Q_P=$3 Q_OUT=$S/$4.txt VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/zz-q.test.ts > $S/$4.log 2>&1; echo "$4 rc=$?"
