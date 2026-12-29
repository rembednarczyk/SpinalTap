import json,sys
R='/tmp/claude-0/s/999399459739/scratchpad/reka2/'
a=json.load(open(R+f'przed-{sys.argv[1]}.json'));b=json.load(open(R+f'po-{sys.argv[1]}.json'))
w={}
for k in a:
    n=sum(p['j']!=q['j'] or p['w']!=q['w'] for p,q in zip(a[k],b[k]))
    e=max(abs(x-y) for p,q in zip(a[k],b[k]) for x,y in zip(p['j'],q['j']))
    g=k.split()[1]; o=w.setdefault(g,[0,0,0,0]); o[0]+=1; o[1]+=n>0; o[2]+=n; o[3]=max(o[3],e)
for g,o in w.items(): print(g,f'postaci {o[0]}, rozne {o[1]}, klatek {o[2]}, max {o[3]:.2g}')
