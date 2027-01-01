cd $1; rm -f $2; DBG=$2 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/roll-landing.test.ts -t "something else" > $2.log 2>&1
