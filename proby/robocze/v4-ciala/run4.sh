cd /tmp/claude-0/s/999399459739/scratchpad/v4-ciala/wt
export VITEST_MAX_WORKERS=2; rm -f ../c.txt
OUT=$PWD/../c.txt pnpm exec vitest run packages/engine/test/v4-b.test.ts -t "wczytany" > ../c.log 2>&1
