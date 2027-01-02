import json,sys,collections
ds=[json.load(open(a)) for a in sys.argv[1:]]
g=collections.OrderedDict()
for k in ds[0]:
    f,w,v,s,u,a=k.split('|'); 
    g.setdefault((f,u,int(w)),[]).append(k)
for q,ks in g.items():
    print(q,' || '.join(' '.join('%5.1f'%max(d[k][i] for k in ks) for i in range(6)) for d in ds))
