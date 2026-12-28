import json
D='/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/'
L=lambda n:json.load(open(D+n))
m,p,h=L('r3-main.json'),L('r3-po.json'),L('r3-head.json')
def cmp(a,b,f):
    w=[0,0]
    for x,y in zip(a,b):
        assert (x['k'],x['id'])==(y['k'],y['id'])
        if f(x): w=[max(w[0],max(abs(i-j) for i,j in zip(x['m'],y['m']))),max(w[1],max(abs(i-j) for i,j in zip(x['bent'],y['bent'])))]
    return w
t=lambda x:x['does']=='types'
print('rozmowa po-main',cmp(p,m,lambda x:not t(x)),'pisanie po-head',cmp(p,h,t),'pisanie po-main',cmp(p,m,t),'rozmowa head-main',cmp(h,m,lambda x:not t(x)))
for i in sorted({x['id'] for x in m}):
    r=[x for x in m if x['id']==i]
    if t(r[0]): continue
    sp=lambda k:[round(max(x[k][c] for x in r)-min(x[k][c] for x in r),4) for c in range(3)]
    R=lambda v,n=3:[round(q,n) for q in v]
    e=[max(max(abs(a-b) for a,b in zip(x['frac'],x['clip'][d])) for x in r) for d in range(3)]
    l=r[-1]; print(i,l['cast'],l['does'],R(l['at'],1),sp('at'),'y',R(l['y']),sp('y'),'z',R(l['z']),'bent',R(l['bent'],1),'clip err',R(e))
