S=/tmp/claude-0/s/999399459739/scratchpad
(cd $S/p1d-r2/v3 && /home/user/bin/seki-heavy timeout 600 node ref.mjs) > $S/p1d-r2/out/ref.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/farba
for k in 0 1 2 3; do VITEST_MAX_WORKERS=2 node tools/dowod/src/mutate.ts $S/p1d-r2/mut$k.json --out $S/p1d-r2/mut-out$k > $S/p1d-r2/out/mut$k.log 2>&1; echo "kod $?" >> $S/p1d-r2/out/mut$k.log; done
echo koniec > $S/p1d-r2/out/koniecm
