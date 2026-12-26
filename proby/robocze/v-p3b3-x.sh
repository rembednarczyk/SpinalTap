cd /tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
/home/user/bin/seki-heavy timeout 600 bash -c 'cd /tmp/claude-0/s/999399459739/scratchpad/v-p3b3 && pnpm exec vitest run packages/engine/test/v-ile.test.ts packages/engine/test/v-czas.test.ts > ../v-p3b3-x1.log 2>&1; cd ../v-p3b3-main && pnpm exec vitest run packages/engine/test/v-czas.test.ts > ../v-p3b3-x2.log 2>&1'
echo K > v-p3b3-x.done
