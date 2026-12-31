cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3d-po
while ! grep -q '^dow' /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/stan; do sleep 3; done
for d in po przed; do cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3d-$d; /home/user/bin/seki-heavy timeout 500 pnpm sonda /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/v-seki.ts --timeout 400 --out /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/seki2-$d > /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/seki2-$d.log 2>&1; echo "seki2-$d $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/stan; done
