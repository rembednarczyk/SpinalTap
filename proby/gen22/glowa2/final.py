import sys,time
import scene_poprz as S0
from gbr import *
import seki as SK,A,B,acc
def mori_dzis(morph=None):
    ps=SK.vrm('ganger',morph=morph)
    for p in ps:
        n=p.name
        if 'SKIN' in n: p.mat.tex=S0.tint(Image.fromarray(p.mat.tex),hx('#d9ad8a'))
        elif 'HAIR' in n: p.mat.tex=S0.tint(Image.fromarray(p.mat.tex),hx('#4a3326'));p.mat.col=np.ones(3,np.float32)
        elif 'Tops' in n: p.mat.tex=S0.tint(Image.fromarray(p.mat.tex),hx('#c9c2b0'))
        elif 'Brow' in n: p.mat.col=hx('#4a3326')*.6
    ps=[p for p in ps if 'Tie' not in p.name]
    g=[Part('okulary',q.P,q.N,q.UV,q.T,Mat(col=(.06,.06,.07),kind='dark',grp=5,ink=.4)) for q in S0.glasses_game()];o=[p for p in ps if not p.mat.alpha];return o+g+[p for p in ps if p.mat.alpha]
def place(ps,rot=0,off=(0,0,0),s=1.,arms=True):
    """Postać do sceny: ramiona opuszczone z T, obrót i przesunięcie."""
    r=np.radians(rot);R=np.array([[np.cos(r),0,np.sin(r)],[0,1,0],[-np.sin(r),0,np.cos(r)]]);o=[]
    for p in ps:
        P=p.P.astype(float).copy();N=p.N.astype(float).copy()
        if arms and p.mat.grp==3 or 'Body_00' in p.name:
            q=np.abs(P[:,0]);w=smooth01(.095,.155,q)*(P[:,1]>1.2);a=np.radians(72)*w*np.sign(P[:,0]);yc=P[:,1].max()*0+arm_y;c=np.stack([np.sign(P[:,0])*.115,np.full(len(P),yc)],1);d=P[:,:2]-c;P[:,0]=np.where(w>0,c[:,0]+d[:,0]*np.cos(a)+d[:,1]*np.sin(a),P[:,0]);P[:,1]=np.where(w>0,c[:,1]-d[:,0]*np.sin(a)+d[:,1]*np.cos(a),P[:,1]);nx,ny=N[:,0].copy(),N[:,1].copy();N[:,0]=nx*np.cos(a)+ny*np.sin(a);N[:,1]=-nx*np.sin(a)+ny*np.cos(a)
        o.append(Part(p.name,P@R.T*s+off,N@R.T,p.UV,p.T,p.mat))
    return o
arm_y=1.36
if __name__=='__main__':
    w=sys.argv[1]
    if w=='por':
        g,a,b,s=mori_dzis(),A.build(),B.build(),SK.vrm('seki');I=[];L=[]
        for ps,n,y in((g,'Mori dziś (ganger.vrm, barwy z manifestu)',1.60),(a,'Droga A: siatka ganger.vrm odkształcona',1.60),(b,'Droga B: głowa od zera',1.60),(s,'Seki (seki.vrm) dla porównania',1.465)):
            for v,l in((0,'przód'),(35,'trzy czwarte'),(90,'bok')): I.append(render(ps,v,size=560,ss=3,target=(0,y,-.01)));L.append(f'{n}: {l}')
        sheet(I,3,D+'arkusz_porownanie.png',L)
    if w=='shader':
        g,a,b,s=mori_dzis(),A.build(),B.build(),SK.vrm('seki');I=[];L=[]
        for ps,n,y in((g,'Mori dziś',1.60),(a,'A',1.60),(b,'B',1.60),(s,'Seki',1.465)):
            for gm,l in((True,'jak dzisiejsza gra'),(False,'kreskówka arkuszowa')):
                for v in(0,35): I.append(render(ps,v,size=460,ss=3,target=(0,y,-.01),game=gm,shadows=True));L.append(f'{n}, {l}')
        sheet(I,4,D+'arkusz_shader.png',L)
    if w=='rozmowa':
        s=SK.vrm('seki',ymin=1.0);b=B.build();g=mori_dzis();I=[]
        for m,n in((b,'B'),(g,'dziś')):
            sc_=place(m,38,(.20,0,.05),1.03,arms=(n!='B'))+place(s,-34,(-.21,0,-.02),1.04)
            sc_=[p for p in sc_ if not p.mat.alpha]+[p for p in sc_ if p.mat.alpha]
            for i,p in enumerate(sc_): 
                if p.mat.grp: p.mat=Mat(**{**p.mat.__dict__});p.mat.grp=p.mat.grp+(0 if p.P[:,0].mean()>0 else 200)
            for gm in(False,True): I.append((render(sc_,0,size=600,w=1000,ss=2,h=.50,target=(0,1.575,0),dist=1.7,game=gm),f'Kadr rozmowy: Mori {n} i Seki, '+('cieniowanie jak w grze' if gm else 'cieniowanie arkuszowe')))
        sheet([i[0] for i in I],2,D+'arkusz_rozmowa.png',[i[1] for i in I])
