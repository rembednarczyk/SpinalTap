cd /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy
while kill -0 $(cat /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-low.pid) 2>/dev/null; do sleep 3; done
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 840 pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-mut > /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-mut.log 2>&1
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-mut.log
