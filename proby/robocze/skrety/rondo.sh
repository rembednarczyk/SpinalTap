cd $1; RO=$2 VITEST_MAX_WORKERS=1 timeout 1200 pnpm exec vitest run packages/sim/test/zz-rondo.test.ts > $2.log 2>&1; echo $? > $2.kod
