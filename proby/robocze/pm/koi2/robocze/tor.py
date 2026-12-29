import json,numpy as np
t=json.load(open('tor.json'))
for n in ['woks-full-elewacje.npy','woks-full.npy']:
    d=np.load(n); by={}
    for T,x,y,z in t:
        i=(int((x-280)*4),int((y-5)*4),int((z+97)*4))
        if all(0<=a<b for a,b in zip(i,d.shape)): by.setdefault(T,[]).append((round(float(d[i]),1),round(x),round(y,1),round(z,1)))
    print(n,' '.join('%s:%s@%s'%(T,min(v)[0],min(v)[1:]) for T,v in by.items() if T>=1))
