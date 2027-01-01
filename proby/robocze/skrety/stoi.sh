#!/bin/bash
# stoi.sh <katalog repo> <plik wyniku>
S=/tmp/claude-0/s/999399459739/scratchpad/skrety; cd $1; rm -f $2
KONCE=$S/konce.json WYNIK=$2 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 3400 pnpm exec vitest run packages/sim/test/zz-stoi.test.ts > $2.log 2>&1; echo $? > $2.kod
