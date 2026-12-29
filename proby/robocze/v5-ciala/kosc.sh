cd /tmp/claude-0/s/999399459739/scratchpad/v5-ciala/wt
while [ ! -f ../mut.done ]; do sleep 2; done
cp ../v5-kosc.test.ts packages/engine/test/
OUT=$PWD/../kosc.txt VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/v5-kosc.test.ts > ../kosc.log 2>&1
rm packages/engine/test/v5-kosc.test.ts; echo k > ../kosc.done
