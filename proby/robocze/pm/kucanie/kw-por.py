import json,sys,collections
P='/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/'
b=json.load(open(sys.argv[1]));ds=[json.load(open(x)) for x in sys.argv[2:]]
g=collections.OrderedDict()
for k in ds[0]:
    w=k.split('|')
    if k in b: g.setdefault((w[1],w[4],w[2],w[0]),[]).append(k)
tot=[[0,0,0,0] for _ in ds]
for q,ks in g.items():
    s='%-26s'%' '.join(q)
    M=[max(b[k][i] for k in ks) for i in range(6)]
    s+=' main kol %4.1f bio %4.1f |'%(M[0],M[1])
    for n,d in enumerate(ds):
        V=[max(d[k][i] for k in ks) for i in range(6)]
        s+=' %4.1f%s %4.1f%s kost %4.1f/%4.1f j %4.1f/%4.1f |'%(V[0],'*' if V[0]>1.1*M[0] else ' ',V[1],'*' if V[1]>1.1*M[1] else ' ',V[2],M[2],V[5],M[5])
        tot[n][0]+=V[0]>1.1*M[0]; tot[n][1]+=V[1]>1.1*M[1]
        tot[n][2]+=sum(d[k][0]>1.1*b[k][0] for k in ks); tot[n][3]+=sum(d[k][1]>1.1*b[k][1] for k in ks)
    print(s)
print(len(g),'grup; ponad 1,1: kolano, biodra, pojedyncze kolano, biodra z',sum(map(len,g.values())),tot)
