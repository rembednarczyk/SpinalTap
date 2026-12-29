"""Głowa Bronki: rzeźba z generatora gry (karta Moriego jako start) przerobiona na kobietę ok. 50 lat."""
import sys, json, copy, os
H=os.path.dirname(os.path.abspath(__file__)); C=H+'/../characters'; sys.path.insert(0,C)
import numpy as np
from PIL import Image
import sculpt as S, face as F, paint as P, openings, headmesh as HM
from headmesh import rgb, smoothstep as ss
card=json.load(open(C+'/chars/mori/karta.json')); g=card['glowa']
# --- kształt
S.HOLLOW,S.JOWL=.30,.13
r=g['przekroje']['punkty']
for row in r:
    y=row[5][1]
    k=np.interp(y,[-13,-9.5,-5.5,-1.2,1.8,4,7.2,9.8,14,23],[.66,.72,.76,.80,.85,.895,.935,.955,.965,.965])
    kz=np.interp(y,[-13,-5.5,-1.2],[.80,.82,1.0])
    for q in row:
        q[0]*=k; q[2]=(q[2]+1.6)*kz-1.6 if y<-1.2 else q[2]
        if y<6 and q[2]>6: q[2]-=.25*(1-max(y,0)/6)            # drobniejszy podbródek
        if 13<=y<=20 and q[2]>6: q[2]-=.15                     # gładsze czoło
f=g['pola_wysokosci']
f['grzbiet_nosa_yz']=[[y,9.1+(z-9.1)*.80-(.12 if y<9.5 else 0)] for y,z in f['grzbiet_nosa_yz']]
f['nos_pol_szerokosci_yx']=[[y,x*.84] for y,x in f['nos_pol_szerokosci_yx']]
f['luk_brwiowy']['wysokosc']=.10; f['oczodol']['glebokosc']=.42; f['jablko_adama']['wysokosc']=0; f['miesien_szyi']['wysokosc']=.42
f['kosc_policzkowa']['wysokosc']=.40
g['oko']['srodek']=[3.0,11.75]; g['oko']['pol_szerokosci']=1.50; g['oko']['patrzy']=[-.05,-.10]
g['oko']['promien_teczowki']=.70
g['usta']['pol_szerokosci']=2.2; g['usta']['y']=4.75
pal=card['paleta']; pal.update(skin='#e0ae90',skora_cien='#a8705f',skora_gleboki_cien='#7c4348',usta='#bd7468',tusz='#2a1220',brow='#54424a',eye='#5f8f8a',bialko='#efe8de')
F.lids=lambda c,sg:((.50-.07*ss(.1,.9,c))*np.clip(1-c**2,0,1)**.52*(1-.10*c)+.05*c, -.30*np.clip(1-c**2,0,1)**.7*(1+.18*c)+.06*c)
_ll=F.lip_line; F.lip_line=lambda c,s:-.04*np.cos(np.pi*c)-.02-.62*np.abs(c)**2.2
P.faces.lids=F.lids; P.faces.lip_line=F.lip_line
def mouth(a,y,z,g):
    m=g['usta']['y']; b=S.bump
    z=z+.30*b(a,y,0,5.75,1.9,1.0)+.46*b(a,y,.30,5.22,1.35,.40)+.56*b(a,y,0,4.12,1.2,.48)
    z=z-.30*b(a,y,0,3.0,1.6,.42)+.26*b(a,y,.0,1.35,1.2,.85)
    return z-.22*np.exp(-((y-m)/.16)**2)*ss(2.5,1.8,a)-.2*b(a,y,2.3,4.7,.35,.4)-.08*b(a,y,0,6.2,.28,.7)
S.mouth=mouth
# --- rysunek
P.SKIN=2048
SOCZ=-1  # lewa strona postaci (x<0): soczewka zamiast oka
def skin_picture(sc):
    place=lambda view:(lambda p:P.Atlas.face(view(p)))
    cv=P.Canvas(P.SKIN,place(sc.front),{sg:place(v) for sg,v in sc.side.items()},rgb(pal['skin']))
    ink,thin,deep=rgb(pal['tusz']),rgb(pal['skora_gleboki_cien']),rgb(pal['skora_cien'])
    s=cv.stroke
    # tony: chłodny policzek, nos
    cv.fill([(3.6,9.6),(5.2,9.4),(5.4,8.2),(4.2,7.4),(3.0,8.3)],rgb('#c9785c'),.10,60,True)
    # płaty cienia
    cv.shade([(0,7.3),(.9,7.25),(1.5,7.2),(1.3,6.9),(.8,6.7),(0,6.6),(-.8,6.7),(-1.3,6.9),(-1.5,7.2),(-.9,7.25)],10)
    cv.shade([(-1.2,3.65),(-.5,3.4),(.5,3.4),(1.2,3.65),(.7,3.1),(0,2.95),(-.7,3.1)],25)
    cv.shade([(1.0,12.9),(1.9,13.45),(3.4,13.4),(4.7,12.9),(5.1,12.1),(4.5,12.6),(3.1,12.9),(1.9,12.55),(1.35,11.6)],25,mirror=True)
    cv.shade([(6.4,8.6),(5.2,7.7),(4.4,6.6),(3.9,5.2),(4.6,5.6),(5.6,6.6),(6.5,7.6)],85,blur=14,mirror=True)
    # płat od strony włosów
    cv.shade([(4.6,13.0),(5.3,11.5),(5.6,9.2),(5.0,7.4),(4.5,5.4),(3.9,3.4),(3.0,1.4),(3.8,1.0),(5.4,2.8),(6.6,6),(7.1,10),(6.8,14)],55,blur=2)
    # nos: jedna strona kreską, skrzydełka
    s([(1.0,8.15),(1.42,8.0),(1.62,7.6),(1.45,7.15),(1.1,7.05)],.09,ink,ends=(.0,.4),mirror=True)
    cv.oval((.66,7.08),(.30,.12),ink,-12,mirror=True)
    s([(.52,11.6),(.62,10.4),(.60,9.3)],.075,deep,.9,(.0,.0))
    # bruzdy: krótkie, tylko tyle, by był wiek
    s([(1.75,7.6),(2.2,6.9),(2.6,6.0),(2.7,5.5)],.075,thin,.85,(.1,0),mirror=True)
    s([(2.62,4.1),(2.85,3.4),(2.75,2.8)],.07,thin,.85,mirror=True)
    c=np.linspace(-1,1,17); y,w=g['usta']['y'],g['usta']['pol_szerokosci']; yl=y+F.lip_line(c,0); lip=rgb(pal['usta'])
    up=np.stack([w*c*.97,yl+.62*np.clip(1-np.abs(c)**1.6,0,1)-.13*np.exp(-(c/.14)**2)],1); lo=np.stack([w*c*.92,yl-.70*np.clip(1-c**2,0,1)**.8],1)
    cv.fill(np.concatenate([up,np.stack([w*c,yl],1)[::-1]]),tuple(int(v*.78) for v in lip),.9,3,soft=False)
    cv.fill(np.concatenate([np.stack([w*c,yl],1),lo[::-1]]),lip,.85,4,soft=False)
    cv.fill([(-.75,y-.30),(0,y-.36),(.6,y-.30),(0,y-.46)],rgb('#d59284'),.7,3)
    s(np.stack([w*1.02*c,yl],1),.13,ink,ends=(.5,.5)); s([(-.8,3.75),(0,3.62),(.8,3.75)],.07,thin,.9)
    # oczy
    (ex,ey),ew=g['oko']['srodek'],g['oko']['pol_szerokosci']; t=np.linspace(-1,1,17)
    for sg in (1,-1):
        u,l=F.lids(t,sg); x=ex+ew*t; at=lambda a,b:np.stack([sg*np.asarray(a),ey+np.asarray(b)],1)
        s(at(np.append(x,x[-1]+.42),np.append(u+.10,u[-1]+.10)),.32,ink,ends=(.25,.15),belly=.62)
        s(at(x[5:],l[5:]-.03),.07,ink,.9,(.0,.5))
        s(at(x[1:],u[1:]+.46-.12*t[1:]),.13,ink,1.,(.1,.1)); cv.shade(at(np.r_[x[1:],x[1:][::-1]],np.r_[u[1:]+.12,(u[1:]+.44-.12*t[1:])[::-1]]),40,blur=2)
        s(at(x[2:-1],l[2:-1]-.50),.085,thin,.95,(.2,0)); s(at(x[4:]-.05,l[4:]-.95+.08*t[4:]**2),.07,thin,.8,(0,.1))
        cv.fill(at([ex-1.2,ex,ex+1.2,ex+.9,ex,ex-.9],[-.45,-.42,-.35,-.95,-1.1,-.95]),rgb('#9a6a72'),.28,14)
        far=ex+ew+.45
        for dy,long in ((.12,.75),(-.28,.9),(-.62,.7)): s([(sg*far,ey+dy*.6),(sg*(far+long*.5),ey+dy),(sg*(far+long),ey+dy*1.7)],.06,thin,.85,(.2,0))
        # brwi: wąskie, lekko ściągnięte
        b=np.array([[1.15,13.02],[2.3,13.55],[3.5,13.98],[4.7,13.88],[5.6,13.42],[4.7,13.62],[3.5,13.66],[2.3,13.10],[1.20,12.55]]) + [0,.12]
        top,low=HM.curve(b[:5],12),HM.curve(b[4:][::-1],12); cv.fill(np.concatenate([top,low[::-1]])*[sg,1],rgb(pal['brow']),soft=False)
    # czoło i nasada nosa: skupienie
    s([(.62,14.6),(.80,13.8),(.52,12.9)],.17,ink,1.,(.05,.1)); s([(-.70,14.5),(-.80,13.7),(-.50,12.9)],.15,ink,1.,(.05,.1)); cv.shade([(.75,13.9),(.0,13.3),(-.75,13.9),(-.5,12.7),(.5,12.7)],45)
    s([(-2.9,16.1),(-1.2,16.3),(.8,16.2),(2.6,16.35)],.065,thin,.8); s([(-1.6,17.3),(.2,17.4),(1.8,17.25)],.05,thin,.6)
    cv.fill([(-.20,8.3),(.02,8.5),(-.02,8.0),(-.22,7.9)],(255,236,220),.9)
    # szyja
    for sg in (1,-1): s([(sg*3.4,-2.0),(sg*2.7,-4.4),(sg*1.7,-7.4)],.08,thin,.8,(0,.1))
    s([(-2.6,-3.0),(-.8,-3.35),(1.0,-3.3),(2.6,-2.9)],.06,thin,.8); s([(-2.4,-5.6),(-.6,-5.9),(1.4,-5.7)],.05,thin,.7)
    im,sh=cv.out(); x=sc.at(np.stack([c.ravel() for c in np.meshgrid(np.interp((np.arange(P.SKIN)+.5)/P.SKIN,F.ACROSS[1],F.ACROSS[0]),np.interp(-(np.arange(P.SKIN)+.5)/P.SKIN,-np.array(F.UPWARD[1]),F.UPWARD[0]))],1)).reshape(P.SKIN,P.SKIN,3)
    sh=P.under_jaw(sh,x); P.draw_ear(im,sh,g,pal)
    q=(1-sh.clip(0,128)/128)[...,None]*.95; im=im*(1-q)+im*np.array(rgb(pal['skora_cien']))/np.array(rgb(pal['skin']))*q
    P.draw_inner(im,sh,pal); return im.round().clip(0,255).astype(np.uint8)
sc=S.Sculpt(g); at=P.Atlas(card); fc=F.Face(sc,at); skin=fc.skin(); e=g['malzowina']; e['srodek']=[-6.55,10.4,-1.15]; e['skala']=.84
ear=F.ear(g,at); eyes=openings.eyes(fc,skin); mou=openings.mouth(fc,skin)
def warp(p):
    p=np.array(p,float); x,y,z=p[:,0].copy(),p[:,1].copy(),p[:,2].copy(); a=np.abs(x); przod=ss(-2,4,z)
    # krótszy dół twarzy
    y2=np.interp(y,[-13,-2,-.4,2.95,4.75,7.0,9.5,11.75,16,23],[-12.2,-.95,.75,3.75,5.30,7.35,9.6,11.75,15.7,22.3])
    # drobniejszy nos
    n=np.exp(-((y-8.0)/2.0)**2)*ss(2.6,1.2,a)*ss(8.3,9.3,z); x=x*(1-.16*n); z=z-(z-9.0)*.20*n*(z>9)
    # węższa broda i żuchwa
    k=1-.15*ss(8.5,2.0,y)*ss(-2.0,-.6,y); k*=1-.035*ss(8.0,4.75,y)*ss(-2.0,-.6,y); x=x*k
    # większe oczy
    for sg in (1,-1):
        d=np.hypot(x-sg*3.0,(y-11.75)*1.15); w=.13*np.exp(-(d/1.9)**4)*(z>3); x=x+(x-sg*3.0)*w; y2=y2+(y-11.75)*w*1.2
    return np.stack([x,y2,z],1)
for q in [skin,ear,*eyes,*mou]: q.p=warp(q.p)
os.makedirs(H+'/g',exist_ok=True); Image.fromarray(skin_picture(sc)).save(H+'/g/skora.png'); Image.fromarray(P.detail_picture(card)).resize((1024,1024)).save(H+'/g/detal.png')
o={}
for i,q in enumerate([skin,ear,*eyes,*mou]): 
    print(q.name,q.slot,len(q.t)); o.update({f'{i}_p':q.p,f'{i}_n':q.n,f'{i}_uv':q.uv,f'{i}_t':q.t,f'{i}_s':q.slot+'|'+q.name})
np.savez(H+'/g/glowa.npz',siatka=warp(sc.x[::6,::6].reshape(-1,3)).reshape(sc.x[::6,::6].shape),siatkan=sc.n[::6,::6],**o)
