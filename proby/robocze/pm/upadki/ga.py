import json,sys,re,collections
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'
J=json.load(open(K+sys.argv[1]));H=re.compile('skirt|coat',re.I);C=.03
S=J.pop('stawy',{})
for k,P in J.items():
    top=collections.defaultdict(float)
    for x,y,z,b,m in P:
        if H.search(b) or re.search('hair|sleeve|tie',b,re.I): continue
        c=(round(x/C),round(z/C))
        for i in(-1,0,1):
            for j in(-1,0,1): top[c[0]+i,c[1]+j]=max(top[c[0]+i,c[1]+j],y)
    cl=[(y-top.get((round(x/C),round(z/C)),0),y,x,z,b) for x,y,z,b,m in P if H.search(b)]
    if not cl: print(k,'brak'); continue
    on=sorted(c for c in cl if top.get((round(c[2]/C),round(c[3]/C)),0)>0);off=sorted(c for c in cl if c not in on) if 0 else sorted(c for c in cl if top.get((round(c[2]/C),round(c[3]/C)),0)<=0)
    f=lambda L:f"n{len(L)} 50% {L[len(L)//2][0]*100:.0f} 90% {L[int(len(L)*.9)][0]*100:.0f} maks {L[-1][0]*100:.0f} {L[-1][4][-22:]}" if L else '-'
    print(k,'| nad cialem',f(on),'| nad ziemia',f(off),'| min y',round(min(c[1] for c in cl)*100),'maks y',round(max(c[1] for c in cl)*100))
    by=collections.defaultdict(list)
    for c in cl: by[re.sub('.*(Skirt|Coat)','\\1',c[4],flags=re.I)].append(c[0])
    if len(sys.argv)>2: print('   ',{b:round(max(v)*100) for b,v in by.items()})
