#!/bin/bash
export VITEST_MAX_WORKERS=2
for d in po przed; do cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3c-$d; timeout 1000 pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/v-mapa.ts --timeout 900 --out /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/mapa-$d > /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/mapa-$d.log 2>&1; echo "mapa-$d $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/bieg.stan; done
