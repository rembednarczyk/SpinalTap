set -e
S=/tmp/claude-0/s/999399459739/scratchpad/e14a2; W=/home/user/SpinalTap/.claude/worktrees/rysunek; H=/home/user/bin/seki-heavy; M=$W/packages/app/public/models
cd $W; B=tools/blender/characters/seki/build.py
$H timeout 500 python3 -I $B --out $S/po.vrm | tail -1; $H timeout 500 python3 -I $B --out $S/dlonie.vrm --dlonie | tail -1
cp $S/po.vrm $M/seki.vrm; cp $M/ktx2/raport.json $S/rap0.json; $H timeout 500 pnpm -s wypiek:ktx2 $M/seki.vrm | tail -1
python3 - <<'P'
import json
S='/tmp/claude-0/s/999399459739/scratchpad/e14a2/raport-przed.json';F='/home/user/SpinalTap/.claude/worktrees/rysunek/packages/app/public/models/ktx2/raport.json'
raw=open(S).read();old=json.loads(raw);new={r['file']:r for r in json.load(open(F))}
open(F,'w').write(json.dumps([new['seki.vrm'] if r['file']=='seki.vrm' else r for r in old],indent=1 if raw.startswith('[\n {') else 2,ensure_ascii=False)+('\n' if raw.endswith('\n') else ''))
P
echo PLIKI
