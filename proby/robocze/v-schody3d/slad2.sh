while ! grep -q '^seki2-przed' /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/stan; do sleep 3; done
export VITEST_MAX_WORKERS=2 SLAD_SCENY=bendpairs,trolley,avenue,passers,comings,patrol
for d in po przed; do cd /tmp/claude-0/s/999399459739/scratchpad/v-schody3d-$d; SLAD_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-schody3d/slad-$d /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/sim/test/v-slad.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/slad2-$d.log 2>&1; echo "slad2-$d $?" >> /tmp/claude-0/s/999399459739/scratchpad/v-schody3d/stan; done
