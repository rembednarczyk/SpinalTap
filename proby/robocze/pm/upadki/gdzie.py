import json,sys,math
# gdzie.py plik kto stan strona glowa(0/1)
f,k,st,w,h=sys.argv[1:]
for c in json.load(open(f)):
    if (c['cast'],c['state'],c['way'],c['head'])!=(k,st,w,h=='1'): continue
    R=c['rows'];n=6
    for s in range(0,min(len(R)-n,200),n):
        o=[]
        for i in (0,1):
            m=0
            for a,b in zip(R[s:s+n],R[s+1:s+n+1]):
                fa,fb=a['feet'][i],b['feet'][i]
                if max(fa['boot'],fb['boot'])<.02: m+=min(math.hypot(fb[q][0]-fa[q][0],fb[q][2]-fa[q][2]) for q in 'at' if fb[q])
            F=R[s]['feet'][i]; o.append(f"{m:.2f} a({F['a'][0]:.2f},{F['a'][2]:.2f}) y{F['a'][1]:.2f} b{F['boot']:.2f}")
        print(f"{s/c['fps']:.1f} low {R[s]['low']:.2f} hip({R[s]['hips'][0]:.2f},{R[s]['hips'][2]:.2f})",' | '.join(o))
