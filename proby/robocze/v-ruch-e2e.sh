cd /tmp/claude-0/s/999399459739/scratchpad/v-ruch-wt
timeout 600 /home/user/bin/seki-heavy pnpm build > /tmp/claude-0/s/999399459739/scratchpad/v-ruch-build.log 2>&1
E2E_PORT=4977 pnpm e2e --bg --out /tmp/claude-0/s/999399459739/scratchpad/v-ruch-e2e e2e/models.spec.ts -g "rynek|shadow|marsz" >> /tmp/claude-0/s/999399459739/scratchpad/v-ruch-build.log 2>&1
