S=/tmp/claude-0/s/999399459739/scratchpad; E=$1; export KW=/home/user/SpinalTap/.claude/worktrees/kraweznik; cd $KW; export VITEST_MAX_WORKERS=2
rm -f $S/kraweznik-$E-*.txt
V_L='[[51,104],[81,84],[74,82],[8,21],[24,16],[24,17],[29,28],[30,16],[30,17],[118,119],[15,0],[101,96],[101,97],[94,93],[95,93],[16,30],[50,103],[51,103],[77,79],[24,26]]' V_OUT=$S/kraweznik-$E-lacz.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/kraweznik-lacz.test.ts > $S/kraweznik-$E-lacz.log 2>&1
$S/kraweznik-bieg.sh $E krawez 941,957,911,912,913,921
$S/kraweznik-bieg.sh $E zwykle 941,957,1301
$S/kraweznik-bieg.sh $E cicha 941,957,911,912
$S/kraweznik-bieg.sh $E-n krawez 1301,1302,1303,1304,1305,1306
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/police-over-tiles.test.ts packages/sim/test/police-lanes.test.ts packages/sim/test/police-unit-golden.test.ts packages/sim/test/police-parked-cars.test.ts packages/sim/test/police-parked-street.test.ts packages/sim/test/traffic-golden.test.ts > $S/kraweznik-$E-testy.log 2>&1
echo KONIEC
