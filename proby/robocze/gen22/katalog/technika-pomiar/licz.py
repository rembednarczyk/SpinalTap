"""Rachunki do projekt-technika.md: siłownik łokcia bez kości pomocniczych, naramiennik wagami, wielkość siatek GLB z prób."""
import numpy as np, json, struct, glob, os
# 1. geometria z proteza.py:5 (RP, FI0, KOT): kotwa na ramieniu, sworzeń na dźwigni
RP, F0, K = .034, np.radians(140), np.array([-.112, .037])
def pin(t): a=F0+t*S; return RP*np.array([np.cos(a),np.sin(a)])
for S in (-1, 1):
    d=[pin(np.radians(t))-K for t in (0,30,60,90,110,125,150)]
    print('zgięcie znak',S,'długość mm',[round(np.linalg.norm(x)*1000,1) for x in d],'kierunek °',[round(float(np.degrees(np.arctan2(x[1],x[0]))),1) for x in d])
# 2. mieszanka wag Shoulder .18 / UpperArm .82 na sztywnej części: skala i kąt, projekt dla 78°
f=lambda t:.18+.82*np.exp(1j*np.radians(t)); 
for t in (0,30,60,78,82,90,100,120,150): z=f(t); r=z/f(78); print('ramię',t,'skala w T',round(abs(z),3),'skala wzgl. 78°',round(abs(r),3),'kąt części',round(np.degrees(np.angle(z)),1))
# 3. GLB
def glb(p):
    b=open(p,'rb').read(); n,=struct.unpack_from('<I',b,12); J=json.loads(b[20:20+n]); a=J['accessors']; o=[]
    for m in J['meshes']:
        for q in m['primitives']: o.append((m.get('name'),a[q['attributes']['POSITION']]['count'],a[q['indices']]['count']//3))
    return len(b),o,sum(len(v) and 0 for v in []),[J['bufferViews'][i['bufferView']]['byteLength'] for i in J.get('images',[]) if 'bufferView' in i]
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/'
for p in sorted(glob.glob(D+'poziomy/tmp/**/*.glb',recursive=True)+glob.glob(D+'modyfikacje/v2/tmp/[mk].glb')):
    s,o,_,i=glb(p); print(p[len(D):],s//1024,'KB',o[:4],'obrazy',i)
