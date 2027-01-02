cd /home/user/SpinalTap/.claude/worktrees/e14a; S=/tmp/claude-0/s/999399459739/scratchpad/e14a; W=/root/wzor-seki/e14a
timeout 200 python3 -I tools/blender/characters/seki/build.py --out $S/po.vrm; cd $S; python3 podklad.py; cp po.vrm $W/stroj-po.vrm; cd - >/dev/null
cp $S/po.vrm packages/app/public/models/seki.vrm
/home/user/bin/seki-heavy timeout 200 pnpm -s wypiek:ktx2 packages/app/public/models/seki.vrm
python3 - <<'P'
import json
R='packages/app/public/models/ktx2/raport.json';raw=open('/tmp/claude-0/s/999399459739/scratchpad/e14a/raport-main.json').read();old=json.loads(raw)
n=[x for x in json.load(open(R)) if x['file']=='seki.vrm'][0];o=[x for x in old if x['file']=='seki.vrm'][0]
print({k:(o[k],n[k]) for k in('before','after','rgbaMiB','blockMiB')})
open(R,'w').write(json.dumps([n if x['file']=='seki.vrm' else x for x in old],indent=1,ensure_ascii=False)+('\n' if raw.endswith('\n') else ''))
P
for n in stroj-po pod-po; do /home/user/bin/seki-heavy timeout 400 node tools/character-preview/src/podglad.ts $W/$n.vrm --out $W/orto-$n --arkusze orto --skala 1.04 --bez-raportu; echo "$n kod $?"; done
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run $(ls packages/engine/test/{base-layer,seki-trousers,garment-assets,upper-fit,arm-lean,model-*,seki-eyes,game-models,body-end*,sheet-tones,whole-figure-look}.test.ts packages/app/test/{ktx2-models,character-textures,asset-licenses,model-manifest}.test.ts 2>/dev/null) > $S/testy.log 2>&1; echo testy kod $?
/home/user/bin/seki-heavy timeout 800 pnpm --filter @seki/app build > $S/dist.log 2>&1; echo build kod $?
echo GOTOWE
