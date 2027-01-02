import json,sys,math,re
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'
J=json.load(open(K+sys.argv[1]));pat=sys.argv[2] if len(sys.argv)>2 else '.'
d=lambda a,b:math.hypot(a[0]-b[0],a[2]-b[2])
def back(h,k,a,r):
    # wygiecie kolana w przod (+) lub w tyl (-) od linii biodro-kostka
    D=[a[i]-h[i] for i in range(3)];L=math.sqrt(sum(x*x for x in D));D=[x/L for x in D]
    q=[k[i]-h[i] for i in range(3)];m=sum(q[i]*D[i] for i in range(3));b=[q[i]-D[i]*m for i in range(3)]
    f=[r[1]*D[2]-r[2]*D[1],r[2]*D[0]-r[0]*D[2],r[0]*D[1]-r[1]*D[0]];n=math.sqrt(sum(x*x for x in f)) or 1
    return sum(b[i]*f[i] for i in range(3))/n
print('ujecie | klip droga gra | biodra koniec x z | slizg L P (ponad klip) | kolano wstecz L P | skok kolano/glowa/stopa/dlon cm@s (do 30kl) | biodra m/s najw. | noga po upadku')
for k,v in J.items():
    if not re.search(pat,k): continue
    R=v['rows'];f=v['fps'];n=len(R);r0=[R[0]['h'][1][i]-R[0]['h'][0][i] for i in range(3)]
    sl=[0,0];ex=[0,0];kb=[9,9];kt=[0,0]
    s0=back(R[0]['h'][0],[(R[0]['h'][0][i]+R[0]['a'][0][i])/2+(0,0,.1)[i] for i in range(3)],R[0]['a'][0],r0);S=1 if s0>0 else -1
    for i in range(1,n):
        A,B=R[i],R[i-1];r=[A['h'][1][q]-A['h'][0][q] for q in range(3)]
        for j in(0,1):
            b=S*back(A['h'][j],A['k'][j],A['a'][j],r)
            if b<kb[j]: kb[j]=b;kt[j]=i/f
            if A['but'][j]<.02 and B['but'][j]<.02 and A['bio'][1]>.35:
                g=min(d(A['t'][j],B['t'][j]),d(A['a'][j],B['a'][j]));sl[j]+=g
                c=min(d(A['c']['t'][j],B['c']['t'][j]),d(A['c']['a'][j],B['c']['a'][j])) if 'c' in B else 0
                ex[j]+=max(0,g-c)
    def jump(get):
        m=(0,0)
        for i in range(1,n):
            for a,b in zip(get(R[i]),get(R[i-1])):
                x=math.dist(a,b)*f/30
                if x>m[0]: m=(x,i/f)
        return f'{m[0]*100:.0f}@{m[1]:.2f}'
    vmax=max((R[i-1]['bio'][1]-R[i]['bio'][1])*f for i in range(1,n))
    c=R[-1]['c']['h'];c0=R[1]['c']['h'];e=R[-1]['bio']
    lie=next((i for i in range(n) if R[i]['bio'][1]<.25),n-1)
    lg=max(max(R[i]['a'][0][1],R[i]['a'][1][1]) for i in range(lie,n))
    print(f"{k:27s} {v['way'][:10]:10s}{'m' if v['mirror'] else ' '} sk{v['skip']:.2f}| {d(c,c0):.2f} {d(e,R[0]['bio']):.2f} | {e[0]:+.2f} {e[2]:+.2f} y{e[1]:.2f} | {sl[0]:.2f} {sl[1]:.2f} ({ex[0]:.2f} {ex[1]:.2f}) | {kb[0]*100:+.0f}@{kt[0]:.2f} {kb[1]*100:+.0f}@{kt[1]:.2f} | {jump(lambda q:q['k'])} {jump(lambda q:[q['glo']])} {jump(lambda q:q['a'])} {jump(lambda q:q['d'])} | {vmax:.1f} lezy {lie/f:.2f} | {lg:.2f}")
