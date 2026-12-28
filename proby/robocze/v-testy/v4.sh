cd /tmp/claude-0/s/999399459739/scratchpad/v-testy-wt
sed -i 's/const max = w.speed \* HURRY;/const max = w.speed * (HURRY > 0 ? 0.96 : 1);/' packages/sim/src/systems/ai/crowd-walk.ts
t(){ VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run packages/sim/test/crowd.test.ts --reporter=verbose 2>&1 | grep -E "×|a shot|AssertionError|Tests " | cut -c1-200; }
echo "mutacja, test autora"; t
sed -i 's/after(20)/after(40)/' packages/sim/test/crowd.test.ts; echo "mutacja, 40 s"; t
git checkout -- packages; echo "bez mutacji"; sed -i 's/after(20)/after(40)/' packages/sim/test/crowd.test.ts; t; git checkout -- packages
