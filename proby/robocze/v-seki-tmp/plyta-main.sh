cd /tmp/claude-0/s/999399459739/scratchpad/v-seki-main; export VITEST_MAX_WORKERS=2 OUT2=/tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/plyta-main.txt
/home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/engine/test/v-seki-plyta.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-seki-tmp/plyta-main.log 2>&1
