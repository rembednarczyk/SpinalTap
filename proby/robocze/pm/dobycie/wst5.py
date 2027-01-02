# wst5.py <droga> <plik o9>: wpisuje liczby drogi do WAYS w draw-reach.ts
import json,sys,re,math
way,f=sys.argv[1:3]; X=json.loads(open(f).read().strip().split('\n')[-1]); P='/home/user/SpinalTap/.claude/worktrees/dobycie/packages/engine/src/renderer/draw-reach.ts'; s=open(P).read()
n=lambda v,k=2:('%.*f'%(k,v)).rstrip('0').rstrip('.').replace('-0','-0') or '0'
u=lambda v:(lambda l:'['+', '.join(n(a/l) for a in v)+']')(math.hypot(*v)); V=lambda v,k=2:'['+', '.join(n(a,k) for a in v)+']'
h=lambda o:'{ to: ['+', '.join(V(a) for a in o['to'])+'], bow: '+V(o['bow'])+', elbow: ['+', '.join(u(e) for e in o['elbow'])+'] }'
g=X['grip']; G='elbow: '+u(g['elbow'])
if 'shoulder' in g: G+=f", shoulder: {{ ahead: {n(g['shoulder']['ahead'])}, slide: {V(g['shoulder']['slide'],3)} }}"
if 'chest' in g: G+=f", chest: {n(g['chest'])}"
if 'off' in g: G+=f", off: {V(g['off'],3)}"
t=f"""  {way}: {{
    off: {n(X['off'])}, into: {n(X['into'])}, ahead: {X['ahead']},{f" slides: {n(X['slides'])}," if 'slides' in X else ''}
    reach: {h(X['reach'])},
    grip: {{ {G} }},
    carry: {h(X['carry'])},
    turns: [{', '.join('['+u(a)+', '+u(b)+']' for a,b in X['turns'])}],
  }},
"""
i=s.index(f"\n  {way}: {{")+1; j=s.index("\n  },\n",i)+6; s=s[:i]+t+s[j:]; open(P,'w').write(s); print(t)
