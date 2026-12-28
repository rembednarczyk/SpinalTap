# buduje ciała z tkankami, zapisuje pozy silnika i mierzy; użycie: zmierz.sh <worktree>
set -e
cd "$1"; O=/tmp/claude-0/s/999399459739/scratchpad/0132-e3d; L=""
for c in ${2:-kaito nobu oyaji sachiko tetsu tlum-tega tlum-wysoka ume}; do python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/$c/karta.json --ubrania koszula,spodnie,buty --tkanki --out $O/ciala/$c-po.vrm >/dev/null; python3 -I -c "import json;print('$c',json.load(open('$O/ciala/$c-po.json'))['tkanki'])"; L="$L,$O/ciala/$c-po.vrm"; done
for k in 30 60; do SEKI_POZY="${L#,}" SEKI_POZY_PLACHTA=1 SEKI_POZY_SKOK=1 SEKI_POZY_KLATEK=$k SEKI_POZY_OUT=$O/pozy$k.json timeout 400 /home/user/bin/seki-heavy timeout 280 pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts 2>&1 | grep -E "Tests|Error" ; done
python3 -I tools/blender/characters/tkankicheck.py $O/pozy30.json $O/pozy60.json
