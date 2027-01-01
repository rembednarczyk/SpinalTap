cd /tmp/claude-0/s/999399459739/scratchpad/v-skrety-po
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
FILES=$(git diff --name-only 9bd66cd96..HEAD -- packages/sim/src packages/app/public/map | tr '\n' ' ')
timeout 800 pnpm dowod packages/sim/test/traffic-turns-on.test.ts packages/sim/test/traffic-turns-out.test.ts --files $FILES --base 9bd66cd96
echo kod $?
