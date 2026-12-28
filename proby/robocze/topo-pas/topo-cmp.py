import json,glob,math,sys
def load(d):
    r=json.load(open(d+'/traffic-routes.json'))
    P={};G=[]
    for f in glob.glob(d+'/*.traffic.json'):
        j=json.load(open(f))
        for k in j:
            if k not in('format','tile','layer','attribution','pieces'): G.append((f.split('/')[-1],k,j[k]))
        for p in j['pieces']:
            P.setdefault(p['route'],[]).append(p)
    return r,P,G
A=load(sys.argv[1]);B=load(sys.argv[2])
def d(p,pts):
    m=1e9
    for a,b in zip(pts,pts[1:]):
        dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz
        t=0 if L==0 else max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L))
        m=min(m,math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz))
    return m
def dens(pts):
    o=[]
    for a,b in zip(pts,pts[1:]):
        n=max(1,int(math.dist(a,b)/.25))
        o+=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for k in range(n)]
    return o+[tuple(pts[-1])]
print('routes',len(A[0]['routes']),len(B[0]['routes']),[a['id'] for a in A[0]['routes']]==[b['id'] for b in B[0]['routes']])
for i,(a,b) in enumerate(zip(A[0]['routes'],B[0]['routes'])):
    pa=[p['points'] for p in A[1].get(a['id'],[])];pb=[p['points'] for p in B[1].get(b['id'],[])]
    if pa!=pb or a.get('links')!=b.get('links'):
        res=[]
        for q in pb:
            for p in dens(q):
                m=min((d(p,x) for x in pa if len(x)>1),default=9)
                if m>.02: res.append((m,p))
        print(i,a['id'][:70],a['box'],a.get('links'),b.get('links'),'max',max(res)if res else 0, 'n',len(res)*.25, 'x',(min(p[1][0] for p in res),max(p[1][0] for p in res),min(p[1][1] for p in res),max(p[1][1] for p in res)) if res else '')
print({(g[1]) for g in B[2]}, len(B[2]))
for i in (12,75,77,78,79,81,84): print(i,B[0]['routes'][i]['id'][:200])
print({k:type(v) for k,v in B[0].items()})
print(str(B[1][B[0]['routes'][30]['id']][0])[-900:])
