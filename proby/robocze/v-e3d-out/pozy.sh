S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-e3d-out; cd $S/v-e3d; L=""
for c in oyaji sachiko tlum-tega tlum-wysoka ume; do L="$L,$O/ciala/$c-po.vrm"; done
for k in 30 60; do SEKI_POZY="${L#,}" SEKI_POZY_PLACHTA=1 SEKI_POZY_SKOK=1 SEKI_POZY_KLATEK=$k SEKI_POZY_OUT=$O/pozy$k.json timeout 1500 /home/user/bin/seki-heavy timeout 280 pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts 2>&1 | grep -E "Tests|Error"; done
python3 -I tools/blender/characters/tkankicheck.py $O/pozy30.json $O/pozy60.json; echo KONIEC
