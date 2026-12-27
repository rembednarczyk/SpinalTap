cd /tmp/claude-0/s/999399459739/scratchpad/v2-figury; /home/user/bin/seki-heavy timeout 900 pnpm -s build > /tmp/claude-0/s/999399459739/scratchpad/v2-figury-build.log 2>&1; echo "build $?"
RYNEK_OUT=/tmp/claude-0/s/999399459739/scratchpad/v2-figury-rynek E2E_PORT=4793 pnpm -s e2e --bg --out /tmp/claude-0/s/999399459739/scratchpad/v2-figury-e2e e2e/models.spec.ts -g "stays within the perf budget"
