import json,math,sys
from PIL import Image,ImageDraw
D={d['id']:d for d in json.load(open("dostawcze-lines.json"))}
R={r['id']:r for r in json.load(open("dostawcze-routes.json"))}
def at(P,s):
    for a,b in zip(P,P[1:]):
        l=math.dist(a,b)
        if s<=l: return a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l
        s-=l
    return P[-1]
def panel(key,s,r,size=780):
    d=next(v for k,v in D.items() if key in k); cx,cz=at(d['axis'],s); im=Image.new("RGB",(size,size),"white"); g=ImageDraw.Draw(im); k=size/2/r
    T=lambda p:(size/2+(p[0]-cx)*k,size/2-(p[1]-cz)*k)
    rr=next(v for kk,v in R.items() if key in kk)
    for o in d['obs']: 
        if len(o)>2:g.polygon([T(p) for p in o],fill=(200,190,180),outline=(90,80,70))
    for q in rr['solids']:
        if q['what'] not in('building','barrier') and abs(q['at']['x']-cx)<r and abs(q['at']['z']-cz)<r: 
            t=T((q['at']['x'],q['at']['z'])); g.text(t,q['what'][:9],fill=(160,0,0))
    g.line([T(p) for p in d['axis']],fill=(0,0,255),width=2)
    for i in range(0,60*20,10):
        L=sum(math.dist(a,b) for a,b in zip(d['axis'],d['axis'][1:]))
        if i<L:
            t=T(at(d['axis'],i)); g.text(t,str(i),fill=(0,0,200))
    for L in d['lines']:
        for i in range(0,len(L)-1,3):
            a=L[max(0,i-1)];b=L[min(len(L)-1,i+1)];h=math.dist(a,b) or 1;tx,tz=(b[0]-a[0])/h,(b[1]-a[1])/h
            c=[(L[i][0]+tx*2.9*u+tz*1.025*v,L[i][1]+tz*2.9*u-tx*1.025*v) for u,v in((1,1),(1,-1),(-1,-1),(-1,1))]
            g.polygon([T(p) for p in c],outline=(0,170,0))
        g.line([T(p) for p in L],fill=(255,0,0),width=2)
    g.text((5,5),key+" "+str(s),fill=0)
    return im
P=[a.split("@") for a in sys.argv[2:]]
n=len(P); c=2 if n>1 else 1
W=Image.new("RGB",(780*c,780*((n+c-1)//c)))
for i,(k,s,r) in enumerate(P): W.paste(panel(k,float(s),float(r)),(780*(i%c),780*(i//c)))
W.save(sys.argv[1])
