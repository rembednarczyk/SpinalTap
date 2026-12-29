cd /tmp/claude-0/s/999399459739/scratchpad/v5-ciala/wt
export VITEST_MAX_WORKERS=2; rm -f ../spad.txt
OUT=$PWD/../spad.txt timeout 900 pnpm exec vitest run packages/sim/test/v5-spad.test.ts > ../spad.log 2>&1
echo k > ../spad.done
