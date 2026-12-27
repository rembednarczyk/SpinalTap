import sys,numpy as np
sys.argv=['x'];exec(open('/tmp/claude-0/s/999399459739/scratchpad/p1d2b2-g.py').read().split("def main")[0].replace("P=[","P=0 and ["))
def inv(k,X,Y):
    from itertools import product
    best=None;cx,cz=K[k]['oko']['x'],K[k]['oko']['z'];r=60;c=(cx,cz)
    for it in range(14):
        g=[(c[0]+a*r/20,c[1]+b*r/20) for a in range(-20,21) for b in range(-20,21)]
        e=[(((q[0]-X)**2+(q[1]-Y)**2) if (q:=px(k,*p)) else 1e9,p) for p in g]
        c=min(e)[1];r/=2.2
    return round(c[0],1),round(c[1],1)
for k,n,X,Y in [('koi','KOI drzwi próg',630,420),('koi','KOI lewy dół',80,507),('klin','RAMEN drzwi',370,465),('klin','klinika prawa',620,440),('zdobienia','KLINIKA drzwi',685,660),('zdobienia','KLINIKA prawa',970,690),('mega','Obr róg',290,622),('mega','Setka brama lewa',980,655),('prog','KOI drzwi',670,585),('zach','STARY',100,600)]:
    print(k,n,inv(k,X,Y))
