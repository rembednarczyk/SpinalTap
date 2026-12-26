W=/tmp/claude-0/s/999399459739/scratchpad/oc-rece3
rm -f $W/pom-g.jsonl
/home/user/bin/seki-heavy bash -c "cd $W/g2011przed && WHO=seki,mei,hana,kurosawa ONLY=1 OUT=$W/pom-g.jsonl VITEST_MAX_WORKERS=2 timeout 1200 pnpm exec vitest run packages/engine/test/zz-oc3.test.ts" > $W/pom-g.log 2>&1
echo k > $W/g.koniec
