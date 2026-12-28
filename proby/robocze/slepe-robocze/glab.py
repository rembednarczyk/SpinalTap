import sys; sys.path.insert(0,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze')
from wsp import *
Y=np.array([0,1.,0]); unit=lambda v:v/np.linalg.norm(v)
for naz,f in(('3D Builds','/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/3db.vrm'),('Blender','/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/blender.vrm')):
    o=Osoba(f); q=next(q for q in o.prym if q['mat']=='Mech_00'); k=o.kosci(q['skora']); L=o.poz['J_Bip_L_LowerArm']; H=o.poz['J_Bip_L_Hand']; U=o.poz['J_Bip_L_UpperArm']
    V=q['P'][q['T']].astype(float); gl=q['J'][q['T'][:,0]][np.arange(len(V)),q['W'][q['T'][:,0]].argmax(1)]; dol=gl==k.index('J_Bip_L_LowerArm'); G,F=V[~dol],V[dol]
    print(naz,'zgiecie spoczynkowe',math.degrees(math.acos(unit(L-U)@unit(H-L))).__round__(1))
    fr=1 if rot(H,90,L,OS)[2]<rot(H,-90,L,OS)[2] else -1
    for a in np.arange(103,108,.5):
        R=rot(F,a*fr,L,OS); h=np.concatenate([przec(G,R),przec(R,G)])
        if len(h): 
            r=np.linalg.norm((h-L)-np.outer((h-L)@OS,OS),axis=1)*1000; print('  os gry',a,len(h),'kolnierze (r>50):',(r>50).sum())
    if naz=='3D Builds':
        for a in(0,15,30,60,90,105):
            p=(rot(G.reshape(-1,3),-a*fr,L,OS)-L)*1000; p0=(G.reshape(-1,3)-L)*1000
            m=(np.linalg.norm(p0[:,[0,2]],axis=1)<32.5)&(abs(p0[:,1])<20.7)&(np.linalg.norm(p[:,[0,2]],axis=1)<32)
            print('  beben za wewnetrzna sciana policzka (21 mm) o mm',a,round(abs(p[m,1]).max()-21,2))
    else:
        sr=abs((F-L)@OS*1000); w=np.linalg.norm((F-L)-((F-L)@OS)[...,None]*OS,axis=2)*1000; m=w.max(1)<32
        g=abs((G-L)@OS*1000); wg=np.linalg.norm((G-L)-((G-L)@OS)[...,None]*OS,axis=2)*1000; mg=wg.max(1)<32.1
        print('  tarcza srodkowa do',sr[m].max().round(2),'zewnetrzne od',g[mg].min().round(2))
    s=[x for x in o.prym if 'Body_00_SKIN' in x['mat']]; 
    for nz,ax in(('ramie',unit(U-L)),('przedramie',unit(H-L))):
        d=np.concatenate([((x['P'][np.unique(x['T'])]-L)@ax) for x in s]); r=np.concatenate([np.linalg.norm((x['P'][np.unique(x['T'])]-L)-np.outer((x['P'][np.unique(x['T'])]-L)@ax,ax),axis=1) for x in s])
        m=(d>0)&(d<.12)&(r<.07); e=np.sort(d[m])*1000; print('  skora',nz,'najblizej osi mm',e[:1].round(1),'brzeg do',np.quantile(e,.2).round(1))
