S=/tmp/claude-0/s/999399459739/scratchpad
cd $1; OUT=$S/oslona-arms-$2.txt VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/zz-oslona-arms.test.ts > $S/oslona-arms-$2.log 2>&1
