cd /home/user/SpinalTap/.claude/worktrees/dostawcze; S=/tmp/claude-0/s/999399459739/scratchpad
export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 600 pnpm dowod tools/glitch-scan/test/van-lines.test.ts --files packages/sim/src/content/traffic-net.ts packages/sim/src/content/barrier-room.ts packages/sim/src/content/lublin/barrier-cuts.generated.ts packages/app/public/map --base origin/main --out $S/dostawcze-dowod3 > $S/dostawcze-dowod3.log 2>&1
echo DOWOD
/home/user/bin/seki-heavy timeout 850 pnpm mutate $S/dostawcze-mutT.json --out $S/dostawcze-mT1 > $S/dostawcze-mT1.log 2>&1
echo MUT1
/home/user/bin/seki-heavy timeout 1500 pnpm mutate $S/dostawcze-mutT.json --auto-linie --auto-progi --base 28ad85dcd --only zadna --out $S/dostawcze-mT2 > $S/dostawcze-mT2.log 2>&1
echo KONIEC
