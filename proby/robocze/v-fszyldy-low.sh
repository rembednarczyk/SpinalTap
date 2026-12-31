cd /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy
while kill -0 $(cat /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-dow.pid) 2>/dev/null; do sleep 3; done
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-c-po.json VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/v-fszyldy-c.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-t1.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-main
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-c-przed.json VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/v-fszyldy-c.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-t2.log 2>&1
echo gotowe >> /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-t2.log
