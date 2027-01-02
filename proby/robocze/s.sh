M=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
cd /home/user/SpinalTap/.claude/worktrees/kucanie
V_OUT=$M/$1.json timeout 900 pnpm exec vitest run --root . packages/engine/test/r2-slad.test.ts 2>&1 | grep -E "Tests|rror:"
python3 -I - $M/$1.json <<P
import json,sys
d=json.load(open(sys.argv[1]))
print(len(d),"ponad 15/60s:",sum(x['most']>15*60/x['fps'] for x in d),"najwięcej 60:",max(x['most'] for x in d if x['fps']==60),"30:",max(x['most'] for x in d if x['fps']==30))
for x in sorted(d,key=lambda x:-x['most']*x['fps'])[:6]: print({k:x[k] for k in('turn','fps','at','walks','most','when')})
low=[(min(r[-2:]),max(0,min(r[-2:])),r[0],x['turn'],x['fps'],x['at'],x['walks']) for x in d for r in x['rows']]
print("but najniżej",min(low)[0::2],"oba nad ziemią",max(low,key=lambda l:l[1])[1:])
P
