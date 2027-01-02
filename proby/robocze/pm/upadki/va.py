import json,sys,math,re
# va.py <plik> [wzorzec] [-b baza] [-s] : -s zwijaj po stanie i upadku
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'
A=sys.argv[1:];B=None;S='-s' in A
if '-b' in A: i=A.index('-b');B=json.load(open(K+A[i+1]+'.json'));del A[i:i+2]
A=[a for a in A if a!='-s'];J=json.load(open(K+A[0]+'.json'));pat=A[1] if len(A)>1 else '.'
def rot(p,q):
    def M(o):
        x,y=o;return [x,y,[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]]
    a,b=M(p),M(q);t=sum(a[i][j]*b[i][j] for i in range(3) for j in range(3));return math.degrees(math.acos(max(-1,min(1,(t-1)/2))))
def yaw(r,j): return math.degrees(math.atan2(r['t'][j][0]-r['a'][j][0],r['t'][j][2]-r['a'][j][2]))
def seg(p,a,b):
    d=[b[i]-a[i] for i in range(3)];t=max(0,min(1,sum((p[i]-a[i])*d[i] for i in range(3))/sum(x*x for x in d)));return math.dist(p,[a[i]+d[i]*t for i in range(3)])
def wiersz(k,v):
    R=v['rows'];f=v['fps'];n=len(R);g=f/30;o={}
    def best(name,fn):
        m=(0,0)
        for i in range(1,n):
            for j in(0,1):
                x=fn(R[i],R[i-1],j)
                if x>m[0]: m=(x,i/f)
        o[name]=m
    best('obr',lambda a,b,j:rot(a['o'][j],b['o'][j])*g)
    for nm,c in(('kost','a'),('kol','k'),('dlon','d')): best(nm,lambda a,b,j,c=c:math.dist(a[c][j],b[c][j])*100*g)
    best('glo',lambda a,b,j:math.dist(a['glo'],b['glo'])*100*g)
    m=(0,0)
    for j in(0,1):
        s0=None
        for i in range(n):
            r=R[i]
            if r['but'][j]<.02 and r['k'][j][1]>.2 and r['bio'][1]>.35 and math.hypot(r['t'][j][0]-r['a'][j][0],r['t'][j][2]-r['a'][j][2])>.7*math.dist(r['t'][j],r['a'][j]):
                y=yaw(r,j)
                if s0 is None: s0=y
                d=abs((y-s0+180)%360-180)
                if d>m[0]: m=(d,i/f)
            else: s0=None
    o['stoj']=m
    o['udo']=min((seg(R[i][q][j],R[i]['h'][t],R[i]['k'][t])*100,i/f) for i in range(min(n,int(f))) for j in(0,1) for t in(0,1) for q in('d','kn'))
    if 'gap' in R[0]: o['wgl']=max((max(q[1] for q in r['gap'])*100,i/f) for i,r in enumerate(R))
    if B and k in B: o['droga']=max((math.dist(R[i]['bio'],B[k]['rows'][i]['bio'])*100,i/f) for i in range(min(n,len(B[k]['rows']))))
    return o
G={}
for k,v in J.items():
    if not re.search(pat,k) or not v['rows']: continue
    o=wiersz(k,v)
    if S:
        r=k.split('/')[1];t=G.setdefault(re.match('[a-z]+',r)[0]+'-'+v['way'],{})
        for q,x in o.items():
            if q not in t or (x[0]<t[q][0] if q=='udo' else x[0]>t[q][0]): t[q]=(*x,k)
    else: print(f"{k:26s} {v['way'][:9]:9s}{'m' if v['mirror'] else ' '}",' '.join(f"{q} {x[0]:.0f}@{x[1]:.2f}" for q,x in o.items()))
for s,t in sorted(G.items()): print(f"{s:16s}",' '.join(f"{q} {x[0]:.0f}@{x[1]:.2f}({x[2][:2]}{x[2].split('/')[1].replace(s.split('-')[0],'')[:11]})" for q,x in t.items()))
for k,v in J.items():
    if re.search(pat,k):
        for t,u in v['ub'].items(): print(f"{k:24s} lezy {v['lie']:.2f} +{t}: nad {u['nad']*100:.0f} ({u['w']}) obok {u['obok']*100:.0f} ({u['wo']}) pod {u['glab']*100:.0f} zlych {u['ile']}/{u['n']}")
