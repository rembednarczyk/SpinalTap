export VITEST_MAX_WORKERS=2
until [ -f /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/goldbase/v-podesty3-goldbase.meta.json ] || grep -q ELIFE /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/goldbase.log; do sleep 3; done
cd /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/wt; pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/v-podesty3-prof.ts --out /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/prof > /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/prof.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/base; pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/v-podesty3-profbase.ts --out /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/profbase > /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/profbase.log 2>&1
echo K > /tmp/claude-0/s/999399459739/scratchpad/v-podesty3/prof.done
