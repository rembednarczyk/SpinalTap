import json,sys,numpy as np
from scipy import ndimage as nd
for n in sys.argv[1:]:
    d=json.load(open(n));lo=d['lo'];q=d['q'];S=(280,76,116)
    g=np.zeros(S,bool)
    names={}
    for k,v in d['o'].items():
        a,b,c=map(int,k.split(','))
        if a<280 and b<76 and c<116: g[a,b,c]=1; names[(a,b,c)]=v
    dist=nd.distance_transform_edt(~g)*q
    np.save(n.replace('.json','.npy'),dist)
    print(n,'szyny: najwyzsza przeszkoda nad deptakiem (z -92..-74) co 4 m wzdluz x, i nazwy')
    from collections import Counter
    c=Counter(v for k,v in names.items() if 20<k[2]<92 and k[1]>8)
    print(c.most_common(8))
    for x in range(284,350,4):
        row=[]
        for z in range(-95,-71,3):
            col=g[int((x-280)*4):int((x-276)*4),:,int((z+97)*4):int((z+100)*4)].any(axis=(0,2))
            i=np.nonzero(col)[0]; row.append('%5.1f'%(5+(i.max()+1)*q) if len(i) else '    -')
        print(x,' '.join(row))
