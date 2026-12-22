"""Zakresy kątów stawów z danych klipów gry (odczyt pliku, bez Blendera). Kąt opuszczenia ręki: 0 poza T, 90 pionowo w dół (w płaszczyźnie czołowej klatki)."""
import json,re,math,sys
R='/home/user/SpinalTap/packages/engine/src/renderer/clips/'
def load(f):
    t=open(R+f).read(); out={}
    for m in re.finditer(r'^\s*(\w+): (\{.*\}),?\s*$',t,re.M):
        try: out[m[1]]=json.loads(m[2])
        except Exception as e: print('pominięty',m[1],e)
    return out
v=lambda a,i:a[i*3:i*3+3]
sub=lambda a,b:[x-y for x,y in zip(a,b)]
def ang(a,b):
    d=sum(x*y for x,y in zip(a,b))/(math.hypot(*a)*math.hypot(*b) or 1); return math.degrees(math.acos(max(-1,min(1,d))))
def pct(l,p): l=sorted(l); return l[min(len(l)-1,int(p*len(l)))]
B=load('body-clips.generated.ts'); L=load('leg-clips.generated.ts')
print('klipy ciała',len(B),'nóg',len(L))
allA=[];res=[]
for n,c in B.items():
    a=c['arms']
    if not a: continue
    ad=[];el=[];wr=[]
    for f in range(c['frames']):
        r=a[f*18:f*18+18]
        for s,sg in ((0,-1),(1,1)):
            u,fo,h=v(r,s*3),v(r,s*3+1),v(r,s*3+2)
            # opuszczenie w płaszczyźnie czołowej: x na zewnątrz, y w dół
            ad.append(math.degrees(math.atan2(-u[1],u[0]*sg))); el.append(ang(u,fo)); wr.append(ang(fo,h))
    res.append((n,max(ad),pct(ad,.5),max(el),max(wr))); allA+= [(n,x,y,z) for x,y,z in zip(ad,el,wr)]
print('z rękami',len(res)); 
for r in sorted(res,key=lambda r:-r[3]): print('%-14s opuszcz. max %4.0f med %4.0f  łokieć max %4.0f  nadg max %4.0f'%r)
E=[x[2] for x in allA]; D=[x[1] for x in allA]; W=[x[3] for x in allA]
for t in (90,100,110,120,125,130,140): print('łokieć >',t,'%.1f%% próbek'%(100*sum(e>t for e in E)/len(E)), 'klipów',len({x[0] for x in allA if x[2]>t}))
for t in (62,70,75,80,85,90,95,100): print('opuszczenie >',t,'%.1f%%'%(100*sum(t<d<180 for d in D)/len(D)))
for t in (30,45,60): print('nadgarstek >',t,'%.1f%%'%(100*sum(w>t for w in W)/len(W)))
def legs(c,n):
    k=[];hp=[]
    for f in range(c['frames']):
        r=c['legs'][f*24:f*24+24]
        for s in (0,1):
            h,kn,an=v(r,s*4),v(r,s*4+1),v(r,s*4+2); k.append(ang(sub(kn,h),sub(an,kn))); hp.append(ang(sub(kn,h),[0,-1,0]))
    return max(k),max(hp)
K=[(n,*legs(c,n)) for d in (B,L) for n,c in d.items() if c.get('legs')]
for r in sorted(K,key=lambda r:-r[1])[:14]: print('noga %-14s kolano max %4.0f  udo od pionu max %4.0f'%r)
for n in ('walk','walkM','run','runM','idle','idleM'):
    for r in K:
        if r[0]==n: print('noga %-14s kolano max %4.0f udo %4.0f'%r)
