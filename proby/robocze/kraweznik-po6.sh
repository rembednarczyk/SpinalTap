S=/tmp/claude-0/s/999399459739/scratchpad; export KW=/home/user/SpinalTap/.claude/worktrees/kraweznik; cd $KW; export VITEST_MAX_WORKERS=2 E=po6
rm -f $S/kraweznik-$E*.txt
while kill -0 11690 2>/dev/null; do sleep 5; done
V_L='[[51,104],[81,84],[74,82],[8,21],[24,16],[24,17],[29,28],[30,16],[30,17],[118,119],[15,0],[101,96],[101,97],[94,93],[95,93],[16,30],[50,103],[51,103],[77,79],[24,26]]' V_OUT=$S/kraweznik-$E-lacz.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/kraweznik-lacz.test.ts > $S/kraweznik-$E-lacz.log 2>&1
$S/kraweznik-bieg.sh $E krawez 941,957,911,912,913,921
$S/kraweznik-bieg.sh $E zwykle 941,957,1301
$S/kraweznik-bieg.sh powrot krawez 941,957 5 6000
echo KONIEC
