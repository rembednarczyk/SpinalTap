#!/bin/bash
R=/tmp/claude-0/s/999399459739/scratchpad/rondo; W=/home/user/SpinalTap/.claude/worktrees/rondo; H=/home/user/bin/seki-heavy; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2; S16=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16
until [ -f $R/r2/k2.done ]; do sleep 2; done; rm -f /tmp/claude-0/s/999399459739/scratchpad/rondo/r2/k2.done
cd $W
$H timeout 880 pnpm mutate $R/mut5.json --no-lock --out $R/mut5 > $R/mut5.log 2>&1; echo $? > $R/mut5.kod
$H timeout 880 pnpm gates --only typecheck,lint --out $R/gates2 > $R/gates2.log 2>&1; echo $? > $R/gates2.kod
$H timeout 880 pnpm exec vitest run packages/sim/test/{police-unit-golden,determinism,determinism-cars,determinism-floor-content,traffic-junction-meets,traffic-rounds,traffic-round-tiles,traffic-round-drive,traffic-landing-behind,trolley-stop-after-turn}.test.ts > $R/r2/testy2.log 2>&1; echo $? > $R/r2/testy2.kod
cd $R; ./kpl.sh main m0 'dmow moh'; ./kpl.sh exp k2 'moh h1'
cd $W; $H timeout 890 pnpm mutate --auto-linie --auto-progi --base 8380f2cab --testy packages/sim/test/traffic-rounds.test.ts packages/sim/test/traffic-round-tiles.test.ts packages/sim/test/trolley-stop-after-turn.test.ts --no-lock --out $R/mut6 > $R/mut6.log 2>&1; echo $? > $R/mut6.kod
$H bash $R/syrena.sh $R/exp r2/syr-k $S16; $H bash $R/syrena.sh $R/main r2/syr-m $S16
cd $R/exp; for i in 1 2; do [ $i = 1 ] && P="-340,-70;-438,-76;-105,-61;593,392;188,79;224,167;-361,67;456,-153;736,283" || P="912,437;872,740;876,642;733,739;-86,300;388,766;340,701;-394,-245"
cp $R/../luk2/pomiar.test.ts packages/sim/test/zz-rondo-miejsca$i.test.ts; P=$P ZIARNA=1,2,3,4 WYNIK=$R/r2/k2-miejsca$i.txt VITEST_MAX_WORKERS=1 $H timeout 890 pnpm exec vitest run packages/sim/test/zz-rondo-miejsca$i.test.ts > $R/r2/k2-miejsca$i.log 2>&1; rm -f /tmp/claude-0/s/999399459739/scratchpad/rondo/exp/packages/sim/test/zz-rondo-miejsca$i.test.ts; done
cd $R; ./kpl.sh exp k2 'lub prz prz0 h2 h3 cicha'; ./kpl.sh main m0 'lub prz prz0 h1 h2 h3'; echo ok > $R/r2/kon3.done
