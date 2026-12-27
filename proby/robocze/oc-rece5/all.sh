cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece5
while kill -0 11862 2>/dev/null || kill -0 8910 2>/dev/null; do sleep 3; done
echo "m przed seki,mei koniec" >> m.koniec
h=/home/user/bin/seki-heavy
run() { # kopia test who out
$h bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/$1 && WHO=$3 OUT=/tmp/claude-0/s/999399459739/scratchpad/oc-rece5/$4 VITEST_MAX_WORKERS=2 timeout 1200 pnpm exec vitest run packages/engine/test/$2.test.ts" > /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/$4-${3%%,*}.log 2>&1; echo "rc=$? $1 $2 $3" >> all.koniec; }
run przed zz-r seki,mei,hina,hana r-przed.jsonl
run po zz-r hina,hana r-po.jsonl
run po zz-p x p-po.txt
run przed zz-p x p-przed.txt
$h bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/przed && timeout 900 node tools/character-preview/src/ocena.ts /tmp/claude-0/s/999399459739/scratchpad/oc-rece5/kadry-przed inni" > z-przed.log 2>&1; echo "rc=$? z" >> all.koniec
run po zz-r ume,tetsu,kaito,kurosawa r-po.jsonl
run przed zz-r ume,tetsu,kaito,kurosawa r-przed.jsonl
run po zz-m hina,hana,ume m-po.jsonl
run przed zz-m hina,hana,ume m-przed.jsonl
run po zz-m tetsu,kaito,kurosawa m-po.jsonl
run przed zz-m tetsu,kaito,kurosawa m-przed.jsonl
echo KONIEC >> all.koniec
