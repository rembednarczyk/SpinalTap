import json,glob,math
def pr(p,l):
    best=None
    pts=list(zip(l[::2],l[1::2])) if not isinstance(l[0],(list,tuple)) else l
    s=0
    for a,b in zip(pts,pts[1:]):
        dx,dz=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dz)
        if L==0: continue
        t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L/L))
        q=(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);d=math.hypot(*q)
        sg=1 if (dx*q[1]-dz*q[0])>0 else -1
        if best is None or d<best[0]: best=(d,sg,s+t*L)
        s+=L
    return best
ax={'dpm':[329.8,-270,329.4,-242.5,330.1,-206.1,330.4,-200.3,332.5,-189.8,334,-183.6,336.1,-179],'niec':[24.2,328.7,26.9,327.4,32.5,325.2,81.3,310.9,90.1,309],'szk':[884.7,737.1,884.5,733.1,884.9,726.8,877.5,642.1,875,633.4,868.7,618.3,853.7,580],'cicha':[-187.6,160,-177,227.8,-176.8,229.8]}
half={'dpm':3.6,'niec':2.5,'szk':2.75,'cicha':3}
b=[4.3,-14.2,8.4,12.2,-4.4,14.2,-8.5,-12.2]
w=[(-187.3+x,217.8+z) for x,z in zip(b[::2],b[1::2])]
for n,o in(('dpm',(334.2,-194.6)),('dpm',(333.5,-197.5)),('dpm',(327.6,-196.5)),('dpm',(327.7,-194.3)),('niec',(63.5,313.5)),('szk',(859.5,602.5)),*[('cicha',p) for p in w]):
    d=pr(o,ax[n]);print(n,o,'od osi %.2f strona %d s %.1f'%d,'krawedz',half[n])
rt={'dpm':['Dolna Panny Marii#krakowskie-2-0.16:f','Dolna Panny Marii#krakowskie-2-0.16:b'],'niec':['Niecała#niecala-1-0.1:b+Niecała#niecala-1-0.1:f'],'szk':['Szkolna#podzamcze-1-1.5:f+'],'cicha':['Cicha#']}
for lab,d in(('BASE',S:='%s/base/packages/app/public/map'%__file__.rsplit('/',1)[0]),('HEAD','packages/app/public/map')):
    P=[p for f in glob.glob(d+'/*.traffic.json') for p in json.load(open(f))['pieces']]
    for n,ids in rt.items():
        prof={}
        for p in P:
            if any(p['route'].startswith(i) for i in ids):
                q=p['points']
                for a,b in zip(q,q[1:]):
                    m=max(1,int(math.dist(a,b)*2))
                    for k in range(m):
                        x=(a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m);r=pr(x,ax[n])
                        if r[0]<5: prof.setdefault((r[1],int(r[2]//4)*4),[]).append(r[0])
        for sg in(1,-1): print(lab,n,sg,' '.join('%d:%.2f'%(s,min(v)) for (g,s),v in sorted(prof.items()) if g==sg))
