M=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
cd /home/user/SpinalTap/.claude/worktrees/kucanie
V_OUT=$M/$1.json timeout 900 pnpm exec vitest run --root . packages/engine/test/r2-przerw.test.ts 2>&1 | grep -E "Tests|rror:"
python3 -I - $M/$1.json <<P
import json,sys
d=json.load(open(sys.argv[1]))
for w in("on","up"):
  e=[x for x in d if x['what']==w]
  print(w,len(e),{k:round(max(x[k] for x in e),1) for k in('hip','knee','ankle','over')},'low',round(min(x['low'] for x in e),1),'hip>5:',sum(x['hip']>5 for x in e))
  for x in sorted(e,key=lambda x:-x['hip'])[:5]: print({k:(round(v,2) if isinstance(v,float) else v) for k,v in x.items()})
P
