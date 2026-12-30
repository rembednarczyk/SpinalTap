import json,re,math,glob
R='/home/user/SpinalTap/.claude/worktrees/dostawcze/'
N,W={},{}
for f in ('stare-miasto','podzamcze','krakowskie'):
    d=json.load(open(R+f'data/osm/{f}.json'))
    for n in d['nodes']: N[n[0]]=n
    for w in d['ways']: W[w[0]]=w
T=lambda w:w[2] if len(w)>2 else {}
a=re.search(r'LUBLIN_ANCHOR[^=]*=\s*\{[^}]*lat:\s*([\d.]+)[^}]*lon:\s*([\d.]+)',''.join(open(p).read() for p in glob.glob(R+'packages/*/src/**/*geo*.ts',recursive=True)+glob.glob(R+'tools/osm-import/src/*.ts')))
la,lo=map(float,a.groups()); ph=math.radians(la); A=6378137;e2=0.00669438
s=1-e2*math.sin(ph)**2; rn=A/math.sqrt(s)*math.cos(ph); rm=A*(1-e2)/s**1.5
P=lambda n:(math.radians(N[n][2]-lo)*rn, math.radians(N[n][1]-la)*rm)
L=lambda w:sum(math.dist(P(p),P(q)) for p,q in zip(w[1],w[1][1:]))
print('anchor',la,lo)
for i,w in W.items():
    t=T(w)
    if 'highway' in t and 'Archidiako' in t.get('name','') or i in (1305940836,1305889408,1305940837,1306105687,1435832499,1435832498,56965512,1305889407,1305940838,48500135,1306105686):
        print(i,{k:v for k,v in t.items() if k not in('lit','bicycle')},[tuple(round(c,1) for c in P(n)) for n in w[1]][:8],'L',round(L(w),1))
ends=set()
for i,w in W.items():
    if 'Archidiako' in T(w).get('name','') and 'highway' in T(w): ends|=set(w[1])
for i,w in W.items():
    if ends&set(w[1]) and 'Archidiako' not in T(w).get('name',''): print(' joins',i,[tuple(round(c) for c in P(n)) for n in ends&set(w[1])],{k:T(w)[k] for k in T(w) if k in('highway','name','motor_vehicle','oneway','building','surface','access','tunnel','layer')})
for n in N.values():
    if len(n)>3 and n[3].get('barrier'):
        x,z=P(n[0])
        if 560<x<720 and -140<z<80: print(' bar',n[0],round(x),round(z),n[3])
# szerokosc: odleglosc od osi do scian po obu stronach
B=[[P(n) for n in w[1]] for w in W.values() if 'building' in T(w) and all(n in N for n in w[1])]
def ray(p,d):
    best=99
    for b in B:
        for q,r in zip(b,b[1:]):
            ex,ez=r[0]-q[0],r[1]-q[1]; den=d[0]*ez-d[1]*ex
            if abs(den)<1e-9: continue
            t=((q[0]-p[0])*ez-(q[1]-p[1])*ex)/den; u=((q[0]-p[0])*d[1]-(q[1]-p[1])*d[0])/den
            if t>0 and 0<=u<=1: best=min(best,t)
    return best
for i,w in W.items():
    if 'Archidiako' in T(w).get('name','') and 'highway' in T(w):
        for p,q in zip(w[1],w[1][1:]):
            p,q=P(p),P(q); l=math.dist(p,q); d=((q[0]-p[0])/l,(q[1]-p[1])/l)
            for k in range(1,max(2,int(l/5)+1)):
                c=(p[0]+d[0]*k*5,p[1]+d[1]*k*5) if l>5 else ((p[0]+q[0])/2,(p[1]+q[1])/2)
                print('  w',i,round(c[0]),round(c[1]),'L %.1f R %.1f'%(ray(c,(-d[1],d[0])),ray(c,(d[1],-d[0]))),end=';')
print()
rt=0
for f in glob.glob(R+'packages/app/public/map/*.traffic.json'):
    s=open(f).read(); i=s.find('Archidiako')
    if i>=0: print(f[-20:],s[max(0,i-60):i+1500])
print('=====REL')
Rl={}
for f in ('stare-miasto','podzamcze','krakowskie'):
    for r in json.load(open(R+f'data/osm/{f}.json'))['relations']: Rl[r[0]]=r
x=next(iter(Rl.values())); print(str(x)[:300])
for r in Rl.values():
    if any(isinstance(e,dict) and 'building' in e for e in r):
        for i in re.findall(r'\d{6,}',str(r[1])):
            w=W.get(int(i))
            if w and all(n in N for n in w[1]): B.append([P(n) for n in w[1]])
pts=[]
for f in ('2_0','2_-1'):
    s=json.load(open(R+f'packages/app/public/map/{f}.traffic.json'))
    def walk(o):
        if isinstance(o,dict):
            if str(o.get('route','')).startswith('Archidiako'): pts.extend([(o['from'],o['points'])])
            for v in o.values(): walk(v)
        elif isinstance(o,list):
            for v in o: walk(v)
    walk(s)
pts=[tuple(p) for _,l in sorted(pts) for p in l]
acc=0;nx=0
for p,q in zip(pts,pts[1:]):
    l=math.dist(p,q)
    if l<1e-6: continue
    d=((q[0]-p[0])/l,(q[1]-p[1])/l)
    if acc>=nx: print('s%d (%.0f,%.0f) %.1f/%.1f'%(acc,p[0],p[1],ray(p,(-d[1],d[0])),ray(p,(d[1],-d[0]))),end='; '); nx+=6
    acc+=l
