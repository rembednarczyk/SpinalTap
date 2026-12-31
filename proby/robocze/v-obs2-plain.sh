S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-t; export VITEST_MAX_WORKERS=2
while ! grep -q KONIEC $S/v-obs2-dump.log; do sleep 5; done
OUT=$S/v-obs2-plain.json TRYB=plain WHO=kaito,mei,ume,ganger,mori,hina,seki /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/zz-v-obs2.test.ts 2>&1 | grep -E "Tests|rror" | head -5
python3 -I $S/v-obs2-cmp.py $S/v-obs-plain-main.json $S/v-obs2-plain.json; echo KONIEC2
