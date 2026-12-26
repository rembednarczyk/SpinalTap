# Zakresy zgiecia stawow w klipach gry (tylko odczyt plikow *.generated.ts)
import re, json, math
R='/home/user/SpinalTap/packages/engine/src/renderer/clips/'
def load(f):
    out={}
    for l in open(R+f):
        m=re.match(r'\s+(\w+): (\{.*\}),?\s*$', l)
        if m: out[m[1]]=json.loads(m[2])
    return out
def sub(a,b): return [x-y for x,y in zip(a,b)]
def ang(a,b):
    na=math.hypot(*a); nb=math.hypot(*b)
    if na<1e-6 or nb<1e-6: return None
    return math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(a,b))/na/nb))))
def legs(c):
    L=c['legs']; n=c['frames']; o=[]
    for f in range(len(L)//24):
        for s in (0,1):
            p=[L[f*24+s*12+i*3:f*24+s*12+i*3+3] for i in range(4)]
            t=sub(p[1],p[0]); sh=sub(p[2],p[1]); ft=sub(p[3],p[2])
            hipf=math.degrees(math.atan2(t[2],-t[1])); 
            out=-t[0] if s==0 else t[0]
            abd=math.degrees(math.atan2(out,math.hypot(t[1],t[2])))
            o.append((ang(t,sh),hipf,abd,ang(sh,ft)))
    return o
def arms(c):
    A=c['arms']; o=[]
    for f in range(len(A)//18):
        for s in (0,1):
            u,fo,h=[A[f*18+s*9+i*3:f*18+s*9+i*3+3] for i in range(3)]
            out=-u[0] if s==0 else u[0]
            o.append(('LP'[s],ang(u,fo),math.degrees(math.asin(max(-1,min(1,out)))),ang(fo,h),math.degrees(math.acos(max(-1,min(1,-u[1]))))))
    return o
if __name__=='__main__':
    for nm,d in (('NOGI',load('leg-clips.generated.ts')),('CIALO',load('body-clips.generated.ts'))):
        print('==',nm,len(d))
        for k,c in d.items():
            r=''
            if c.get('legs'):
                o=legs(c); r+=f"kol max {max(x[0] for x in o):4.0f} | biodro przod {max(x[1] for x in o):4.0f} tyl {min(x[1] for x in o):4.0f} | odwodz {min(x[2] for x in o):4.0f}..{max(x[2] for x in o):3.0f} | podudzie-stopa {min(x[3] for x in o):3.0f}..{max(x[3] for x in o):3.0f} "
            if c.get('arms'):
                for s in 'LP':
                    o=[x for x in arms(c) if x[0]==s and None not in x]
                    if o: r+=f"|| {s} lok {max(x[1] for x in o):3.0f} odwodz min {min(x[2] for x in o):4.0f} od pionu {min(x[4] for x in o):3.0f}..{max(x[4] for x in o):3.0f} nadg {max(x[3] for x in o):3.0f} "
            print(f'{k:16}',r)
