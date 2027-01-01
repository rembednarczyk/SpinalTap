#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; W=$S/v-luk-wyn; H=/home/user/bin/seki-heavy; export VITEST_MAX_WORKERS=2
while pgrep -f "go.sh zz-v-zewn.test.ts ze1" >/dev/null; do sleep 3; done
M=""; i=0; for p in -340,-70 -438,-76 -105,-61 593,392 188,79 224,167 -361,67 456,-153 736,283 912,437 872,740 876,642 733,739 -86,300 388,766 340,701 -394,-245; do M="$M;m$((++i))|$p"; done
SCENY="${M#;}" ZIARNA=51,52 CZAS=60 $H $W/go.sh zz-v-sceny.test.ts mi1
cd $S/v-luk; $H timeout 800 pnpm dowod packages/sim/test/traffic-narrows-drive.test.ts --files packages/sim/src/systems/traffic-yield.ts --base origin/main > $W/dowod.log 2>&1; echo $? > $W/dowod.kod
$H timeout 880 pnpm mutate $W/mut.json --no-lock --out $W/mut > $W/mut.log 2>&1; echo $? > $W/mut.kod
cd $S/v-luk-rondo; SCENY="cicha|-188,152;luk|-93,325|-93,265;d120|-93,325|-93,265|auto|114:120:0" ZIARNA=8,5,6,22 CZAS=60 WYNIK=$W/rondo.txt $H timeout 850 pnpm exec vitest run packages/sim/test/zz-v-sceny.test.ts > $W/rondo.log 2>&1
$H timeout 850 pnpm exec vitest run packages/sim/test/traffic-narrows.test.ts packages/sim/test/traffic-narrows-drive.test.ts packages/sim/test/traffic-rounds.test.ts packages/sim/test/traffic-round-drive.test.ts > $W/rondo-testy.log 2>&1; echo $? > $W/rondo-testy.kod
echo koniec > $W/kolejka.kod
