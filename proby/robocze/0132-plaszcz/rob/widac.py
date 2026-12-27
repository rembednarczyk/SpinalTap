import json,sys,mib,garmentcheck as gc
from multiprocessing import Pool
def one(a):
    f,c,i=a; global B
    b=gc.Ubrany(f'{mib.O}/{f}.vrm'); P=next(iter(json.load(open(f'{mib.O}/{f}.poz.json')).values()))[c]; return [(j,mib.seen(b,b.posed(P[j])[0])) for j in i]
if __name__=='__main__':
    c,step=sys.argv[1:3]; 
    with Pool(3) as p:
        for f in sys.argv[3:]:
            n={'bieg':(30,90),'siad':(0,135),'kucanie':(0,135),'zwrot':(10,60),'chód':(0,60)}[c]; k=list(range(*n,int(step))); r=sum(p.map(one,[(f,c,k[i::3]) for i in range(3)]),[]); r=[x for x in sorted(r) if x[1][0]>1]; print(f,c,len(r),'z',len(k),r)
