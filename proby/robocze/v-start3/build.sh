#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-start3
for w in po przed; do (cd $w && pnpm install --offline --frozen-lockfile) > i-$w.log 2>&1; done
(cd przed && /home/user/bin/seki-heavy timeout 880 pnpm build) > b-przed.log 2>&1; echo "przed $?" >> b.done
(cd po && /home/user/bin/seki-heavy timeout 880 pnpm build) > b-po.log 2>&1; echo "po $?" >> b.done
