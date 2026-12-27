for w in seki,mei hina,hana ume,tetsu kaito,kurosawa; do for k in po przed; do
/home/user/bin/seki-heavy bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/$k && WHO=$w OUT=/tmp/claude-0/s/999399459739/scratchpad/oc-rece5/r-$k.jsonl VITEST_MAX_WORKERS=2 timeout 850 pnpm exec vitest run packages/engine/test/zz-r.test.ts" > /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/r-$k-${w%%,*}.log 2>&1; echo "rc=$? $k $w" >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/r.koniec
done; done; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/r.koniec
