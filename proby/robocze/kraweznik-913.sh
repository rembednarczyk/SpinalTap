S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 V_C='[74,138,90,913,861,602,5]'; W=/home/user/SpinalTap/.claude/worktrees/kraweznik
cp $W/packages/sim/test/kraweznik-czas.test.ts $S/kraweznik-base/packages/sim/test/
rm -f $S/kraweznik-913-*.txt
cd $S/kraweznik-base; V_OUT=$S/kraweznik-913-przed.txt timeout 200 pnpm exec vitest run packages/sim/test/kraweznik-czas.test.ts
cd $W; V_OUT=$S/kraweznik-913-po.txt timeout 200 pnpm exec vitest run packages/sim/test/kraweznik-czas.test.ts
V_C='[29,114,60,912,62,315,5]' V_OUT=$S/kraweznik-912n.txt timeout 200 pnpm exec vitest run packages/sim/test/kraweznik-czas.test.ts
V_C='[29,112,60,912,62,315,5]' V_OUT=$S/kraweznik-912m.txt timeout 200 pnpm exec vitest run packages/sim/test/kraweznik-czas.test.ts
