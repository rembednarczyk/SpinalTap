S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for w in v2-p3b3 v2-p3b3-main; do cd $S/$w; /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v2-rowne.test.ts > $S/$w-rowne.log 2>&1; done; echo KONIEC > $S/v2-p3b3-rowne.done
