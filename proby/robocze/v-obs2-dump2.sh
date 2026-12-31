S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-t; export VITEST_MAX_WORKERS=2
while ! grep -q KONIEC3 $S/v-obs2-koszt.log; do sleep 5; done
M() { sed -i "$2" $3; git diff --stat -- $3 | tail -1; OUT=$S/v-obs2-m$1.json TRYB=full WHO=seki /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/zz-v-obs2.test.ts 2>&1 | grep -E "Tests|rror" | head -5; echo "MUTANT $1"; python3 -I $S/v-obs2-cmp.py $S/v-obs2-full.json $S/v-obs2-m$1.json; git checkout -q -- $3; }
P=packages/engine/src/renderer
M glowa 's/if (cut.steps \&\& !cut.blow \&\& fullClears(rig))/if (cut.steps \&\& !cut.blow \&\& rig.full)/' $P/clips/cut-blow.ts
M plecy 's/back: fullClears(rig) ? backOf(rig) : \[\]/back: backOf(rig)/' $P/clips/death-clips.ts
echo KONIEC4
