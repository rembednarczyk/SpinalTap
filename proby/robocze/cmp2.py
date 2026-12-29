import json,math,colorsys
from collections import Counter,defaultdict
exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/cmp.py').read().split("for x,y in zip")[0])
src=open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/cmp.py').read()
sup=h['sup'];exec(src[src.index('def near'):src.index("for n in (")])
print(str(sup[0]['design'])[:300])
def hue(c): x=colorsys.rgb_to_hsv(*c); return round(x[0]*360),round(x[1],2),round(255*(.3*c[0]+.59*c[1]+.11*c[2]))
for n in('near','phone','far'):
    q=h['dump'][n];torn=0;cnt=0;over=0;gear=0
    I=q['i'];m=q['m'];c=q['c']
    pl=lambda i: abs(c[4*i+3]-.83)<.05 and .25<m[2*i]<.75 and m[2*i+1]<4096
    for t in range(0,len(I),3):
        a=I[t:t+3];p=[pl(i) for i in a]
        if not any(p): continue
        cnt+=1
        if not all(p) or len({m[2*i] for i in a})>1: torn+=1
        k=(m[2*a[0]]-.26)/.004
        if abs(k-round(k))>.05: torn+=1
        if k>31.5: gear+=1
        top=round(k)%32
        if top<30 and max(q['u'][2*i+1] for i in a)>top*1.7+.01: over+=1
    print(n,'trojkaty plyt',cnt,'rozdarte',torn,'nad okapem',over,'skrzynki',gear)
q=h['dump']['near']
by=defaultdict(Counter)
for i in range(q['n']):
    if abs(q['c'][4*i+3]-.83)<.05 and .25<q['m'][2*i]<.75 and q['m'][2*i+1]<4096: by[near(q['p'][3*i],q['p'][3*i+2])[1]][tuple(round(x,3) for x in q['c'][4*i:4*i+3])]+=1
for s in sup:
    d=s['design'] or {}
    pr={k:v for k,v in d.items() if isinstance(v,str) and v.startswith('#')}
    skin=by[s['id']].most_common(1)[0][0]
    print(s['id'],s['type'],'sciana',hue(skin),{k:hue([int(v[i:i+2],16)/255 for i in(1,3,5)]) for k,v in pr.items()})
def dist(a,b): return min(math.hypot(p['x']-r['x'],p['z']-r['z']) for w in a['walls'] for p in w for v in b['walls'] for r in v)
for i,a in enumerate(sup):
    for b2 in sup[i+1:]:
        if dist(a,b2)<1.5: print('styk',a['id'],a['type'],b2['id'],b2['type'])
