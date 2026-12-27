T=/tmp/claude-0/s/999399459739/scratchpad/v-nogi4-t.sh
$T wt v-nogi4-drugi drugi x & $T main v-nogi4-drugi drugi x & $T old v-nogi4-drugi drugi x & wait
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-nogi4-old; git checkout -q -- packages/engine/src; for f in packages/engine/test/gait-changes.test.ts packages/app/test/stick-let-go-session.test.ts; do cp $S/v-nogi4-wt/$f $f; done
VITEST_MAX_WORKERS=2 timeout 400 pnpm exec vitest run packages/engine/test/gait-changes.test.ts packages/app/test/stick-let-go-session.test.ts 2>&1 | grep -E "Tests |Test Files" > $S/v-nogi4-dowod-old.txt; git diff --stat >> $S/v-nogi4-dowod-old.txt
cd $S/v-nogi4-wt; VITEST_MAX_WORKERS=2 timeout 400 pnpm exec vitest run packages/engine/test/gait-changes.test.ts packages/app/test/stick-let-go-session.test.ts 2>&1 | grep -E "Tests |Test Files" > $S/v-nogi4-dowod-wt.txt
