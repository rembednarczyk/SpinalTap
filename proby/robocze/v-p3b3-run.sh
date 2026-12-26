cd /tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for x in v-p3b3:v-sonda v-p3b3:v-rowne v-p3b3-main:v-rowne; do cd /tmp/claude-0/s/999399459739/scratchpad/${x%%:*}; /home/user/bin/seki-heavy timeout 700 pnpm exec vitest run packages/engine/test/${x##*:}.test.ts > ../v-p3b3-log-${x%%:*}-${x##*:}.log 2>&1; done; echo KONIEC > ../v-p3b3-run.done
