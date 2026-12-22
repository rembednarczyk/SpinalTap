"""Pochylenie i skręt klatki oraz głowy z danych klipów gry (odczyt pliku). Kąty w stopniach: przód +, bok, skręt."""
import json,re,math
R='/home/user/SpinalTap/packages/engine/src/renderer/clips/'
t=open(R+'body-clips.generated.ts').read(); B={}
for m in re.finditer(r'^\s*(\w+): (\{.*\}),?\s*$',t,re.M):
    B[m[1]]=json.loads(m[2])
def mul(a,b):
    x,y,z,w=a;X,Y,Z,W=b
    return (w*X+x*W+y*Z-z*Y, w*Y-x*Z+y*W+z*X, w*Z+x*Y-y*X+z*W, w*W-x*X-y*Y-z*Z)
def rot(q,v):
    r=mul(mul(q,(*v,0)),(-q[0],-q[1],-q[2],q[3])); return r[:3]
def norm(q):
    l=math.sqrt(sum(c*c for c in q)); return tuple(c/l for c in q)
def kat(q):
    up=rot(q,(0,1,0)); f=rot(q,(0,0,1))
    return (math.degrees(math.atan2(up[2],up[1])), math.degrees(math.atan2(up[0],up[1])), math.degrees(math.atan2(f[0],f[2])))
# głowa jest w klipie zapisana już względem klatki (body-clip.ts: "in the chest's frame")
def zakres(L,i): return min(a[i] for a in L),max(a[i] for a in L)
print('%-16s klatka przód min max bok skręt | głowa wzgl. klatki przód min max bok skręt'%'klip')
R=[]
for n,c in B.items():
    if not c.get('chest') or not c.get('head'): continue
    C=[kat(norm(c['chest'][f*4:f*4+4])) for f in range(c['frames'])]; H=[kat(norm(c['head'][f*4:f*4+4])) for f in range(c['frames'])]
    m=lambda L,i:max(abs(a[i]) for a in L)
    R.append((n,*zakres(C,0),m(C,1),m(C,2),*zakres(H,0),m(H,1),m(H,2)))
for r in sorted(R,key=lambda r:-r[2]): print('%-16s %4.0f %4.0f %4.0f %4.0f | %4.0f %4.0f %4.0f %4.0f'%r)
