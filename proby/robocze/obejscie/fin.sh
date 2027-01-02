S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/obejscie; cd /home/user/SpinalTap/.claude/worktrees/obejscie; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
pnpm dowod packages/sim/test/round-cars.test.ts packages/sim/test/police-crew-blocked.test.ts --files packages/sim/src/systems/ai/round-cars.ts packages/sim/src/world/police-crew.ts --base origin/main --timeout 400 --out $O/dowod > $O/dowod.log 2>&1; echo "kod $?" >> $O/dowod.log
bash $O/t1.sh t2
pnpm -s gates --only typecheck,lint --out $S/obejscie-gates2 > $O/gates2.log 2>&1; echo "kod $?" >> $O/gates2.log
echo KONIEC > $O/fin.koniec
