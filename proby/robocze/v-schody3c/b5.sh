#!/bin/bash
until grep -q koniec4 /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/bieg.stan; do sleep 2; done
cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3c-po; VITEST_MAX_WORKERS=2 timeout 700 pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/v-baza.ts --timeout 600 --out /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/baza > /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/baza.log 2>&1; echo "baza $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3c/bieg.stan
