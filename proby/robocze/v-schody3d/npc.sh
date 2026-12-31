#!/bin/bash
export VITEST_MAX_WORKERS=2
for d in po przed; do cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3d-$d; /home/user/bin/seki-heavy timeout 900 pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/v-npc.ts --timeout 800 --out /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/npc-$d > /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/npc-$d.log 2>&1; echo "npc-$d $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/stan; done
cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3d-po
/home/user/bin/seki-heavy timeout 800 pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/v-seki.ts --timeout 700 --out /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/seki > /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/seki.log 2>&1; echo "seki $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/stan
