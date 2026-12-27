cd /home/user/SpinalTap/.claude/worktrees/mokro
O=/tmp/claude-0/s/999399459739/scratchpad/p1c-dom.out; rm -f $O
VITEST_MAX_WORKERS=2 timeout 100 pnpm exec vitest run packages/engine/test/p1ctmp.test.ts >/dev/null 2>&1
python3 - <<'P'
import re,json
t=open('/tmp/claude-0/s/999399459739/scratchpad/p1c-dom.out').read()
d={l.split(' ')[0]:json.loads(l.split(' ',1)[1]) for l in t.splitlines() if l[:4] in('high','medi')}
p='packages/engine/test/wet-trace.test.ts'
s=open(p).read()
def tab(a):
  r=''
  for i in range(0,len(a),9): r+='      '+' '.join(('null' if x is None else '['+', '.join('%.4g'%v if '%.4g'%v!='0' else '0' for v in x)+']')+',' for x in a[i:i+9])+'\n'
  return '[\n'+r+'    ]'
s=re.sub(r'(    high: )\[.*?\],\n    medium: \[.*?\],\n  \};',lambda m:'    high: '+tab(d['high'])+',\n    medium: '+tab(d['medium'])+',\n  };',s,flags=re.S)
open(p,'w').write(s)
P
