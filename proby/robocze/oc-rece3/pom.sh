W=/tmp/claude-0/s/999399459739/scratchpad/oc-rece3
for k in po przed; do rm -f $W/pom-$k.jsonl; for w in seki,hana,tetsu,kurosawa mei,hina,ume,kaito; do
/home/user/bin/seki-heavy bash -c "cd $W/$k && WHO=$w OUT=$W/pom-$k.jsonl VITEST_MAX_WORKERS=2 timeout 1500 pnpm exec vitest run packages/engine/test/zz-oc3.test.ts" > $W/pom-$k-${w%%,*}.log 2>&1
done; done; echo KONIEC > $W/pom.koniec
