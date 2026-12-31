import json,numpy as np,glob,math
S='/tmp/claude-0/s/999399459739/scratchpad/'
P=json.load(open(S+'v-schody3/grunt-przed/v-grunt.json'));Q=json.load(open(S+'v-schody3/grunt-po/v-grunt.json'))
a,b=[np.fromfile(S+f'v-schody3/grunt-{d}/grunt.f32','<f4') for d in('przed','po')]
print(len(a),len(b),P['idx']==Q['idx'],'komórki drobne',P['szwy']['cells'],Q['szwy']['cells'],'chunków',len(P['szwy']['kom']),len(Q['szwy']['kom']))
print('szwy przed',P['szwy']['out'][:6]);print('szwy po',Q['szwy']['out'][:6])
chunks={};runs=[]
for f in glob.glob(S+'v-schody3-po/packages/app/public/map/*.chunks.json'):
    d=json.load(open(f)); cs=d if isinstance(d,list) else d.get('chunks',d)
    for c in (cs if isinstance(cs,list) else cs.values()):
        chunks[c['id']]=c
rings=[]
for c in chunks.values():
    for g in c['ground']:
        o=g['outline']; r=list(zip(o[::2],o[1::2]))
        if g['surface']=='steps': rings.append(r)
def inr(r,x,z):
    s=False;j=len(r)-1
    for i in range(len(r)):
        if (r[i][1]>z)!=(r[j][1]>z) and x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0]: s=not s
        j=i
    return s
def dist(r,x,z):
    if inr(r,x,z): return 0
    m=1e9
    for i in range(len(r)):
        (ax,az),(bx,bz)=r[i-1],r[i];L=(bx-ax)**2+(bz-az)**2 or 1e-9;t=max(0,min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/L)); m=min(m,math.hypot(x-ax-t*(bx-ax),z-az-t*(bz-az)))
    return m
B=np.array([[min(p[0] for p in r),max(p[0] for p in r),min(p[1] for p in r),max(p[1] for p in r)] for r in rings])
far=[];road=[];n=0
for cid,x0,z0,nx,nz,o in Q['idx']:
    d=b[o:o+nx*nz]-a[o:o+nx*nz]
    for k in np.nonzero(np.abs(d)>0.005)[0]:
        x=x0+.37+k%nx; z=z0+.41+k//nx; n+=1
        near=[rings[i] for i in np.nonzero((B[:,0]-4<x)&(B[:,1]+4>x)&(B[:,2]-4<z)&(B[:,3]+4>z))[0]]
        m=min([dist(r,x,z) for r in near] or [99])
        s=[g['surface'] for g in chunks[cid]['ground'] if g['surface'] in('road','crossing','rail') and inr(list(zip(g['outline'][::2],g['outline'][1::2])),x,z)] if cid in chunks else []
        if m>1.0: far.append((round(m,1),round(float(d[k]),2),round(x,1),round(z,1)))
        if s: road.append((round(m,1),round(float(d[k]),3),round(x,1),round(z,1),s[0]))
print('punktów zmienionych',n,'dalej niż 1 m od schodów',len(far)); print(sorted(far,reverse=True)[:12]); print('na jezdni',len(road),sorted(road,key=lambda t:-abs(t[1]))[:14])
st={}
for c in chunks.values():
    for k in('streets','roads'):
        for s in c.get(k) or []: st[json.dumps(s)[:80]]=s
ex=next(iter(st.values()));print({k:(v if not isinstance(v,list) else v[:4]) for k,v in ex.items()})
res=[]
for m,d,x,z,_ in road:
    best=(1e9,None)
    for s in st.values():
        l=s.get('line') or s.get('points') or s.get('axis') or s.get('path') or []
        if l and isinstance(l[0],(int,float)): l=list(zip(l[::2],l[1::2]))
        elif l and isinstance(l[0],dict): l=[(p['x'],p['z']) for p in l]
        for (ax,az),(bx,bz) in zip(l,l[1:]):
            L=(bx-ax)**2+(bz-az)**2 or 1e-9;t=max(0,min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/L)); q=math.hypot(x-ax-t*(bx-ax),z-az-t*(bz-az))
            if q<best[0]: best=(q,{k:v for k,v in s.items() if not isinstance(v,(list,dict))})
    res.append((round(d,3),round(float(x),1),round(float(z),1),round(best[0],1),best[1]))
for r in sorted(res,key=lambda r:-abs(r[0]))[:10]: print(r)
print('DALEJ niż 1 m, największe:',[tuple(float(v) for v in t) for t in sorted(far,key=lambda t:-abs(t[1]))[:10]])
kom=Q['szwy']['kom']; print({k:kom.get(k) for k in('krakowskie-2-0','podzamcze-1-0','stare-miasto-0-0','krakowskie-0-0')})
sr=[s for c in chunks.values() for s in c.get('stepRuns') or []]; base=len(rings); print('pasów',base,'runs',len(sr),'liczonych',sum('steps' in s for s in sr),'stary próg',(base+28*len(sr))/4,'nowy',28*sum('steps' in s for s in sr)/2,'main: ',(base+28*sum('steps' in s for s in sr))/4)
