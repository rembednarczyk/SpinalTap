import json,sys,math,re
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'
J=json.load(open(K+sys.argv[1]));pat=sys.argv[2]
d=lambda a,b:math.hypot(a[0]-b[0],a[2]-b[2])
for k,v in J.items():
    if not re.search(pat,k): continue
    R=v['rows'];f=v['fps'];print(k,v['way'],f"skip {v['skip']:.2f}")
    for j in(0,1):
        o=[];i=1;n=len(R)
        ok=lambda q:q['but'][j]<.02 and q['bio'][1]>.35
        while i<n:
            if not(ok(R[i]) and ok(R[i-1])): i+=1;continue
            a=i-1
            g=c=0
            while i<n and ok(R[i]):
                A,B=R[i],R[i-1];g+=min(d(A['t'][j],B['t'][j]),d(A['a'][j],B['a'][j]))
                if 'c' in B:c+=min(d(A['c']['t'][j],B['c']['t'][j]),d(A['c']['a'][j],B['c']['a'][j]))
                i+=1
            if g>.015:o.append(f"{a/f:.2f}-{(i-1)/f:.2f} gra {g*100:.0f} klip {c*100:.0f}")
        print('  ','LP'[j],'; '.join(o))
    if len(sys.argv)>3:
        x=int(sys.argv[3]);b0,b1=int(sys.argv[4]),int(sys.argv[5])
        for i in range(max(1,b0),min(n,b1),x):
            q=R[i];F=lambda p:' '.join(f'{u*100:4.0f}' for u in p)
            print(f"{i/f:5.2f} bio {F(q['bio'])} |"+'|'.join(f"{'LP'[j]} kol {F(q['k'][j])} kos {F(q['a'][j])} pal {F(q['t'][j])} but{q['but'][j]*100:4.0f} kl.pal {F(q['c']['t'][j])}" for j in(0,1)))
