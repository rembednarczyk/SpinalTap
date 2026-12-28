"""Jasność klapy z lamówkami i worka od przodu wobec tyłu. przod.py maska|zadania|licz <katalog>"""
import sys,io,json,struct,shutil,numpy as np
from PIL import Image
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/pm/plecak/gra'); from zadania import *
sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/plecak/tools/blender/garments/plecak'); import atlas as A_
KAT=(20,36,60,144,180); PAL=('czarny','brazowy','grafitowy'); KTO=('hina','ganger')
G='/home/user/SpinalTap/.claude/worktrees/plecak/packages/app/public/garments/backpack.glb'
co,kat=sys.argv[1:3]
if co=='maska':
    b=open(G,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); v=j['bufferViews'][j['images'][0]['bufferView']]; o=28+n+v['byteOffset']
    im=np.asarray(Image.open(io.BytesIO(b[o:o+v['byteLength']])).convert('RGB')).copy()
    for i in range(6):
        for kol,naz in (((0,255,0),('plecionka','plecionka-mala')),((0,0,255),('lamowka','sr-lamowka')),((255,0,0),('worek','kieszen','sr-worek','sr-kieszen','kieszen-bok','worek-cien','tyl','spod'))):
            for q in naz:
                x,y,a,h=A_.PANELE[q] if q in A_.PANELE else (*A_.ROLE[q],A_.ROLE[q][2]); im[i*80+y:min(i*80+y+h,i*80+80),x:x+a]=kol
    z=io.BytesIO(); Image.fromarray(im).save(z,'PNG',compress_level=0); 
    # obrazek jest ostatni w buforze
    z=z.getvalue(); z+=b'\0'*(-len(z)%4); v['byteLength']=len(z); j['buffers'][0]['byteLength']=v['byteOffset']+len(z); t=json.dumps(j).encode(); t+=b' '*(-len(t)%4); bn=b[28+n:o]+z
    open(sys.argv[3],'wb').write(struct.pack('<III',0x46546C67,2,28+len(t)+len(bn))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(bn),0x004E4942)+bn)
elif co=='zadania':
    pal=PAL if len(sys.argv)<4 else (sys.argv[3],); pre='m-' if len(sys.argv)>3 else ''
    json.dump([dict(osoba(k,p),pola=[pole(f'{pre}{k}-{p}-{a}.png',{'from':[0,Y[k]+.1,2.0],'to':[0,Y[k],0],'fov':.5},math.radians(a),(600,760)) for a in KAT]) for k in KTO for p in pal],open(kat,'w'))
else:
    r=lambda n:np.asarray(Image.open(f'{kat}/{n}.png').convert('RGB'),float); L=lambda a:a@[.299,.587,.114]
    for k in KTO:
        for p in PAL:
            s={}
            for a in KAT:
                m=r(f'm-{k}-czarny-{a}'); x=L(r(f'{k}-{p}-{a}'))
                d={}
                for n,q in (('klapa',(m[...,1]>m[...,0]+50)&(m[...,1]>m[...,2]+50)),('lamowka',(m[...,2]>m[...,0]+110)&(m[...,2]>m[...,1]+110)),('worek',(m[...,0]>m[...,1]+50)&(m[...,0]>m[...,2]+50))): d[n]=(int(q.sum()),x[q].mean() if q.any() else 0)
                s[a]=d
            for n in ('klapa','lamowka','worek'):
                t=s[180][n][1]; print(k,p,n,' '.join('%d:%.2f(%d px, %.0f)'%(a,s[a][n][1]/t,s[a][n][0],s[a][n][1]) for a in KAT))
