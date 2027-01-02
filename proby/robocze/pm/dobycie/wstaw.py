# wstaw.py: liczby z o-*.txt do WAYS
import json,re,sys
P='/home/user/SpinalTap/.claude/worktrees/dobycie/packages/engine/src/renderer/draw-reach.ts'; s=open(P).read()
def unit(v):
    n=sum(x*x for x in v)**.5; return [round(x/n,2)+0 for x in v]
V=lambda v:'['+', '.join('%g'%x for x in v)+']'
R=lambda v,n=2:[round(x,n)+0 for x in v]
def half(h): return '{ to: [%s], bow: %s%s }'%(', '.join(V(R(o)) for o in h['to']),V(R(h['bow'])),', elbow: [%s]'%', '.join(V(unit(e)) for e in h['elbow']) if 'elbow' in h else '')
for way,f in [a.split('=') for a in sys.argv[1:]]:
    w=json.loads([l for l in open(f) if l.startswith('{')][-1]); g=w['grip']
    gs='elbow: '+V(unit(g['elbow']))
    if 'shoulder' in g: gs+=', shoulder: { ahead: %g, slide: %s }'%(round(g['shoulder']['ahead'],2),V(R(g['shoulder']['slide'],3)))
    if 'chest' in g: gs+=', chest: %g'%round(g['chest'],2)
    if 'off' in g: gs+=', off: '+V(R(g['off'],3))
    t=', '.join('[%s, %s]'%(V(unit(a)),V(unit(b))) for a,b in w['turns'])
    new='''  %s: {
    off: %g, into: %g, ahead: %d,%s
    reach: %s,
    grip: { %s },
    carry: %s,
    turns: [%s],
  },
'''%(way,round(w['off'],2),round(w['into'],2),w['ahead'],''.join(' %s: %g,'%(k,round(w[k],2)) for k in('slides','steady') if k in w),half(w['reach']),gs,half(w['carry']),t)
    m=re.search(r'  %s: \{\n.*?\n  \},\n'%way,s,re.S); s=s[:m.start()]+new+s[m.end():]
open(P,'w').write(s)
