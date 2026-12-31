S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada2-t; export VITEST_MAX_WORKERS=2
R() { OUT=$S/v-obs2-$1.json MODE=$2 WHO=$3 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/zz-v-obs2.test.ts 2>&1 | grep -E "Tests|Error|error" | head -5; }
R plain plain kaito,mei,ume,ganger,mori,hina,seki
python3 -I $S/v-obs2-cmp.py $S/v-obs-plain-main.json $S/v-obs2-plain.json
R full full hina,nao,seki,kaito,goro,mori,ume,sachiko,ganger
python3 -I $S/v-obs2-cmp.py $S/v-obs-full-main.json $S/v-obs2-full.json
M() { sed -i "$2" $3; git diff --stat -- packages/engine/src | tail -1; R m$1 full seki,kaito,ume,sachiko; echo "MUTANT $1"; python3 -I $S/v-obs2-cmp.py $S/v-obs2-full.json $S/v-obs2-m$1.json; python3 -I $S/v-obs2-cmp.py $S/v-obs2-full.json.skirts $S/v-obs2-m$1.json.skirts; git checkout -q -- $3; }
P=packages/engine/src/renderer
M flicks 's/^const FLICKS = 5;/const FLICKS = 15;/' $P/skirt-legs.ts
M alive 's/  if (alive \&\& rig.full) keepPelvis/  if (rig.full) keepPelvis/' $P/clips/body-pose.ts
M sunk 's/const sunk = fullClears(rig) ? sunkBy(rig) : 0;/const sunk = sunkBy(rig);/' $P/clips/death-clips.ts
echo KONIEC
