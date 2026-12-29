cd /tmp/claude-0/s/999399459739/scratchpad/v-reka2-wt
export VITEST_MAX_WORKERS=2 V_CAST=
for i in 1 2; do
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-reka2/c-po timeout 200 pnpm exec vitest run packages/engine/test/v-reka2.test.ts -t cost > /tmp/claude-0/s/999399459739/scratchpad/v-reka2/c.log 2>&1
git checkout -q 8e16b4f49 -- packages/engine/src
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-reka2/c-przed timeout 200 pnpm exec vitest run packages/engine/test/v-reka2.test.ts -t cost >> /tmp/claude-0/s/999399459739/scratchpad/v-reka2/c.log 2>&1
git checkout -q 93b00997c -- packages/engine/src
done
echo KOSZTKONIEC
mv packages/engine/test/v-reka2.test.ts /tmp/claude-0/s/999399459739/scratchpad/v-reka2/
git status --short
timeout 1100 pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-reka2/mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-reka2/mut > /tmp/claude-0/s/999399459739/scratchpad/v-reka2/mut.log 2>&1; echo KOD $?
