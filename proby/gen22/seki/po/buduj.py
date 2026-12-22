"""Warianty Seki: zapis VRM i warstw do arkuszy. python3 -I buduj.py v1|v2|v3 [nazwa]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import time,pickle
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
from vrmio import *
import kob,malo,acc,sculpt as m0
from canvas import *
from gbr import hx
from scipy.spatial import cKDTree
ss=kob.ss
ST=dict(
 v2=dict(skin='#f8dac6',gskin='#f3cdb8',ink='#43201f',lashc='#46151d',line='#a8604f',blush='#ee9c84',lipU='#cf8577',lipL='#e6a093',lipa=.9,gl=.7,lash=.36,bw=.26,brow='#1c2136',white='#f2ece4',white2='#bdb1b8',wing=.45,sock=0,nos=1.,h0='#151d31',h1='#0d1322',h2='#1c2740',h3='#48637f',hy=.30,cheek=0),
 v3=dict(skin='#f3cfb9',gskin='#edc4ad',ink='#371a1c',lashc='#381219',line='#96574a',blush='#e58f78',lipU='#bd7468',lipL='#d58d80',lipa=.9,gl=.7,lash=.40,bw=.32,brow='#171a2b',white='#efe8df',white2='#b0a4ac',wing=.8,sock=0,nos=1.12,fald=.62,h0='#121a2c',h1='#0a101d',h2='#19243b',h3='#54708c',hy=.30,cheek=0))
HAIR=dict(v2=dict(ax=.895,af=.965,ab=.955,lift=.012),v3=dict(ax=.825,af=.955,ab=.905,lift=.016))
def warp_hair(P,h):
    y=P[...,1];z=P[...,2];Q=P.copy();Q[...,0]*=h['ax'];Q[...,2]=np.where(z<0,z*h['af'],z*h['ab']);Q[...,1]=y+h['lift']*ss(1.625,1.50,y);return Q
def fields():return ['blink','a','i','u','e','o']
def full(name):
    par=kob.MID if name=='v2' else kob.FULL;st=ST[name];H=kob.Head(par);K=H.K;cv=kob.canvas(K,hx(st['skin']));malo.paint(cv,H,st);n=1024
    col,sh=cv.out(n);TP,TN=kob.texpos(K,n);sb=sh.astype(np.float32);sh=malo.under(sb,TP,TN,par['lift']);sc=malo.scalp(TP,TN);h0=hx(st['h0'])*255;col=col*(1-sc[...,None])+h0*sc[...,None];sh=sh*(1-sc)+128*sc;sb=sb*(1-sc)+128*sc
    v=V();J=v.J
    # ucho: osobna tekstura w pustym rogu tyłu czaszki
    W=lambda X:H.world(X);iS=lambda P:np.stack([P[:,0]*100/m0.S,(P[:,1]-m0.Y0)*100/m0.S,-(P[:,2]+.002)*100/m0.S],1)
    ears=[]
    for sg in(-1,1):
        zz,yy=-.9,10.2 if name=='v3' else 9.8;kk=(np.abs(K.X[...,2]-zz)<.4)&(np.abs(K.X[...,1]-yy)<.4)&(K.X[...,0]>0);x0=K.X[...,0][kk].mean();e=acc.ear(sg,x0-.10,c=(yy,zz),skin=st['skin'],scale=.80,line=st['line']);ears.append((iS(e.P),e.N*[1,1,-1],e.UV,e.T,e.mat))
    es=150;ex0,ey0=6,430
    et=Image.fromarray(ears[0][4].tex[...,:3]).resize((es,es),Image.BOX);eb=Image.fromarray(ears[0][4].bias.astype(np.uint8)).resize((es,es),Image.BOX);col=col.astype(np.float32);col[ey0:ey0+es,ex0:ex0+es]=np.asarray(et);sb=sh.copy();sh=sh.copy();sh[ey0:ey0+es,ex0:ex0+es]=np.asarray(eb)
    # siatka: twarz, uszy, oczy, wnętrze ust
    P=[H.P0];N=[H.N0];U=[kob.tuv(H.UV)];nf=len(H.P0);TF=[H.T];o=nf
    for e in ears: P.append(e[0]);N.append(e[1]);U.append((np.array([ex0,ey0])+e[2]*es)/n);TF.append(e[3]+o);o+=len(e[0])
    TF=np.concatenate(TF);ne=o;TE=[];p=par
    for sg in(-1,1):
        r=p['ER']-.0;a=np.linspace(-1.75,1.75,11)*p['EHW']/1.46;b=np.linspace(-1.1,1.15,8)*(p['up']+.30)/1.04;A,B=np.meshgrid(a,b);zz=np.sqrt(np.maximum(r*r-A**2-B**2,.05))+p['EZ']-.17;q=np.stack([sg*p['EYE'][0]+A.ravel(),p['EYE'][1]+B.ravel(),zz.ravel()],1);q[:,2]=K.at(K.front(q[:,:2]))[:,2]-.10-.9*np.maximum(np.hypot(A.ravel()/p['EHW'],B.ravel()/(p['up']+.12))-1,0);m=q-[sg*p['EYE'][0],p['EYE'][1],p['EZ']];m/=np.linalg.norm(m,axis=1,keepdims=True)
        P.append(q);N.append(m);U.append(np.stack([.5+(A.ravel()+st.get('look',0))/4.4,.5-B.ravel()/4.4],1));TE.append(acc.grid(8,11)+o);o+=len(q)
    TE=np.concatenate(TE);M=p['MHW'];x=np.linspace(-1.05*M,1.05*M,9);yl=p['MY']+H.lip(x/M);fr=K.at(K.front(np.stack([x*0,x*0+p['MY']],1)))[0,2];zz=fr-.45-.24*x**2
    row=[np.stack([x,yl+d,zz+dz],1) for d,dz in((.45,.0),(-.02,-.1),(-.25,-.5),(-.9,-1.2))];jm=np.concatenate(row);kj=np.repeat([0,0,1,1],9);teeth=np.concatenate([np.stack([x*.80,yl+d,zz+.10],1) for d in(.50,.06)]);oj=o;P+=[jm,teeth];N+=[np.tile([0,0,1.],(len(jm),1)),np.tile([0,0,1.],(18,1))];uj=np.stack([np.tile(np.linspace(.03,.47,9),4),np.repeat([.10,.30,.60,.95],9)],1);U+=[uj,np.tile([.75,.5],(18,1))];TM=np.concatenate([acc.grid(4,9)+o,acc.grid(2,9)+o+36]);o+=54
    P=np.concatenate(P);N=np.concatenate(N);U=np.concatenate(U)
    D=[]
    for f in fields():
        d=np.zeros_like(P);d[:nf]=H.pose(**{f:1.})-H.P0
        if f=='blink': d[ne:oj,2]-=.75;d[ne:oj,1]-=.10
        if f!='blink': w=kob.VOW[f];q=P[oj:oj+36];d[oj:oj+36]=(H.jaw(q,w[0],w[1],inner=True)-q)*kj[:,None]*1.0;d[oj:oj+36,1]-=kj*np.repeat([0,0,.35,.9],9)*w[0];d[oj:oj+54,0]=P[oj:oj+54,0]*(w[1]-1)*.9
        D.append(d)
    ref=np.sign(np.median((np.cross(P[H.T][:,1]-P[H.T][:,0],P[H.T][:,2]-P[H.T][:,0])*N[H.T].mean(1)).sum(1)))
    def orient(T): s_=(np.cross(P[T][:,1]-P[T][:,0],P[T][:,2]-P[T][:,0])*N[T].mean(1)).sum(1)*ref;T=T.copy();T[s_<0]=T[s_<0][:,::-1];return T
    TF[len(H.T):]=orient(TF[len(H.T):]);TE=orient(TE);TM=orient(TM);print('zwrot',ref)
    fr_=(ss(-2,8,P[:nf,2])*ss(-1.5,2.,P[:nf,1]))[:,None]*.13;N[:nf]=N[:nf]*(1-fr_)+np.array([0,.1,1.])*fr_
    f32=lambda a:np.ascontiguousarray(a,np.float32);S=p['S']/100;wP=f32(W(P));wN=f32(N*[1,1,-1])
    wN/=np.linalg.norm(wN,axis=1,keepdims=True)
    # wagi: głowa, pod żuchwą i na karku przejście w szyję
    jn={J['nodes'][j]['name']:k for k,j in enumerate(J['skins'][0]['joints'])};hd,nk,uc,el,er=[jn[k] for k in('J_Bip_C_Head','J_Bip_C_Neck','J_Bip_C_UpperChest','J_Adj_L_FaceEye','J_Adj_R_FaceEye')]
    x,y,z=P.T;yj=np.interp(z,[-9,-4,-1,2,5,8],[3.4,2.6,1.2,-.6,-1.0,-1.0]);wh=np.where(np.arange(len(P))<nf,ss(-3.2,.6,y-yj),1);JO=np.zeros((len(P),4),np.uint16);WE=np.zeros((len(P),4),np.float32);JO[:,0]=hd;JO[:,1]=nk;WE[:,0]=wh;WE[:,1]=1-wh
    e=slice(ne,oj);JO[e,0]=np.where(P[e,0]<0,el,er);m=V.mat;fm,em,mm=v.mat('Face_00_SKIN'),v.mat('EyeWhite'),v.mat('FaceMouth')
    at=dict(POSITION=v.add(wP,'VEC3'),NORMAL=v.add(wN,'VEC3'),TEXCOORD_0=v.add(f32(U),'VEC2'),JOINTS_0=v.add(JO,'VEC4'),WEIGHTS_0=v.add(WE,'VEC4'));tg=[dict(POSITION=v.add(f32(d*[S,S,-S]),'VEC3')) for d in D];ex=J['meshes'][0]['primitives'][0].get('extras')
    J['meshes'][0]['primitives']=[dict(attributes=dict(at),indices=v.add(np.ascontiguousarray(T,np.uint32).ravel(),'SCALAR'),material=mi,mode=4,targets=[dict(t) for t in tg],extras=ex) for T,mi in((TM,mm),(TE,em),(TF,fm))]
    # ciało: bez starej czaszki, szyi nad kołnierzem i czepca
    B=J['meshes'][1]['primitives'];PB=v.A[B[0]['attributes']['POSITION']];keep=[]
    for i,q in enumerate(B):
        nm=J['materials'][q['material']]['name']
        if 'HairBack' in nm or i==3: continue
        T=v.A[q['indices']].reshape(-1,3)
        if 'SKIN' in nm: T=T[~((PB[T][:,:,1]>1.318).any(1)&(np.abs(PB[T][:,:,0])<.09).all(1))];q['indices']=v.add(np.ascontiguousarray(T,np.uint32).ravel(),'SCALAR')
        keep.append(q)
    J['meshes'][1]['primitives']=keep
    # włosy: ta sama siatka, wagi i sprężyny; kształt dopasowany do nowej czaszki, scalone do 2 prymitywów
    HP=J['meshes'][2]['primitives'];h=HAIR[name];Ph=v.A[HP[0]['attributes']['POSITION']];Nh=v.A[HP[0]['attributes']['NORMAL']];a=dict(HP[0]['attributes']);a['POSITION']=v.add(f32(warp_hair(Ph.astype(float),h)),'VEC3');N2=np.nan_to_num(Nh)/np.array([h['ax'],1,.94]);a['NORMAL']=v.add(f32(N2/(np.linalg.norm(N2,axis=1,keepdims=True)+1e-9)),'VEC3');by={}
    for q in HP: by.setdefault(q['material'],[]).append(v.A[q['indices']].ravel())
    J['meshes'][2]['primitives']=[dict(HP[0],attributes=dict(a),indices=v.add(np.concatenate(t).astype(np.uint32),'SCALAR'),material=k) for k,t in by.items()]
    v.J['extensions']['VRM']['blendShapeMaster']=J['extensions']['VRM']['blendShapeMaster']
    mv={i:warp_hair(v.wpos(i)[None],h)[0] for i,nn in enumerate(J['nodes']) if nn['name'].startswith('HairJoint')}
    c=lambda sg:W(np.array([[sg*p['EYE'][0],p['EYE'][1],p['EZ']]]))[0]
    for i,nn in enumerate(J['nodes']):
        if nn['name'] in('J_Adj_L_FaceEye','J_Adj_R_FaceEye'): mv[i]=c(-1 if '_L_' in nn['name'] else 1)
        if nn['name'] in('J_Adj_L_FaceEyeSet','J_Adj_R_FaceEyeSet'): mv[i]=c(-1 if '_L_' in nn['name'] else 1)
    v.move(mv)
    ht=malo.hairtex(st);hm=v.mat('HAIR_01');J['materials'][hm]['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1]
    ir=malo.iris(p,st);mo=Image.new('RGB',(64,64),(96,40,44));mo.paste((62,24,30),(0,12,32,64));ImageDraw.Draw(mo).ellipse((5,30,27,90),fill=(196,96,92));mo.paste((240,234,222),(32,0,64,64))
    # tekstura do gry: projektowane cienie wpalone lekko w kolor
    k_=((128-np.clip(sb,0,128))/128)[...,None]*st.get('bake',.55);sk_=hx(st['skin'])*255;k_=np.clip(((128-np.clip(sb,0,128))/128)[...,None]*1.6,0,1);g1=hx(st['gskin'])*255*(col/sk_).clip(1e-4,1.1)**.55*(1-k_+k_*np.array([.76,.63,.64]));lin=lambda im,G=2.2:Image.fromarray((np.asarray(im.convert('RGB'))/255.)**(1/2.2)*255+.5).convert('RGB') if 0 else Image.fromarray(((np.asarray(im.convert('RGB'))/255.)**(1/G)*255+.5).astype(np.uint8));game=g1*(1-sc[...,None])+255*(hx(st['h0'])**(1/1.45))*sc[...,None]
    v.setimg(v.tex(fm),Image.fromarray(game.clip(0,255).astype(np.uint8)));v.setimg(v.tex(em),lin(ir.resize((512,512),Image.BOX)));v.setimg(v.tex(mm),lin(mo));v.setimg(v.tex(hm),lin(ht,1.45))
    v.prune();info=dict(twarz=len(H.T),uszy=len(TF)-len(H.T),oczy=len(TE),usta=len(TM));ov={'Face_00_SKIN':dict(tex=np.dstack([col.clip(0,255).astype(np.uint8),np.full((n,n),255,np.uint8)]),bias=sh,kind='skinF'),'EyeWhite':dict(tex=np.asarray(ir.convert('RGBA'))),'FaceMouth':dict(tex=np.asarray(mo.convert('RGBA'))),'Body_00_SKIN':dict(kind='skinF'),'HAIR_01':dict(kind='hairF',ink=.8,tex=np.asarray(ht.convert('RGBA'))),'HAIR':dict(kind='hairF',ink=.8)}
    return v,ov,info,H
def g(x,y,cx,cy,rx,ry): return np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)
def v1(kx=.88,ky=.80):
    """Odkształcona siatka dzisiejszej głowy: te same trójkąty, UV i wagi."""
    v=V();J=v.J;q=J['meshes'][0]['primitives'];ip=q[0]['attributes']['POSITION'];C=v.A[ip].astype(float)*[100,100,-100];TG=[t['POSITION'] for t in q[0]['targets']]
    eyv=np.zeros(len(C));eyv[np.unique(np.concatenate([v.A[q[i]['indices']].ravel() for i in(2,3,7)]))]=1;earv=np.zeros(len(C),bool);earv[np.unique(v.A[q[8]['indices']])]=1
    def F(P):
        x,y,z=P.T;a=np.abs(x);s=np.sign(x);x2,y2,z2=a.copy(),y.copy(),z.copy();cx,cy=4.15,144.65
        r=np.hypot((a-cx)/3.2,(y-cy)/2.5);w=1-ss(.95,1.95,r);w=w*ss(.3,1.6,a);x2+=w*(kx-1)*(a-cx);y2+=w*((ky-1)*(y-cy)+.75)-eyv*.30*ss(-.2,.8,y-cy)*ss(3.0,1.4,y-cy)*ss(3.4,2.2,np.abs(a-cx))
        f=ss(3.5,6,z)
        z2+=f*(.55*g(a,y,0,144.4,1.0,2.2)+.35*g(a,y,0,141.9,.9,1.0)) # grzbiet nosa
        x2+=f*a*.45*g(a,y,.6,141.0,1.1,.75);z2+=f*.35*g(a,y,1.0,141.1,.6,.6);y2-=f*.25*g(a,y,0,141.1,1.0,.9)
        m=f*g(a,y,0,138.7,3.0,1.0);x2+=a*.16*m;z2+=f*(.26*g(a,y,0,139.2,1.2,.40)+.34*g(a,y,0,138.1,1.2,.45)-.12*g(a,y,0,137.3,1.4,.35)) # usta
        j=np.exp(-((y-138.2)/2.6)**2);x2-=a*.085*j*ss(2.2,5.0,a);x2-=a*.045*np.exp(-((y-142.2)/2.4)**2)*ss(3,6,a);y2-=.5*ss(141.5,136,y)*ss(-1,4,z);c=g(a,y,0,136.0,4.0,1.1);x2+=a*.16*c*ss(6,3,a) # szczęka, broda
        z2+=f*(-.20*g(a,y,4.6,140.6,1.6,1.4)+.30*g(a,y,5.2,142.8,1.5,.9));x2+=f*.25*g(a,y,5.4,142.8,1.4,.9);x2[earv]=np.where(1,8.6+(a[earv]-8.6)*.65,0);y2[earv]=143.6+(y[earv]-143.6)*.65;z2[earv]=-1.2+(z[earv]+1.2)*.65 # mniej pucołowaty policzek, zaznaczona kość
        return np.stack([x2*np.where(s==0,1,s),y2,z2],1)
    def nrm(P,Ts):
        _,k=np.unique(C.round(4),axis=0,return_inverse=True);k=k.ravel();n=np.zeros((k.max()+1,3));fn=np.cross(P[Ts[:,1]]-P[Ts[:,0]],P[Ts[:,2]]-P[Ts[:,0]])
        for i in range(3): np.add.at(n,k[Ts[:,i]],fn)
        n=n[k];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
    def sm(n,it=3): # wygładzenie normalnych po krawędziach (sklejone szwy)
        _,k=np.unique(C.round(4),axis=0,return_inverse=True);k=k.ravel();g_=np.zeros((k.max()+1,3));g_[k]=n;E=np.concatenate([k[T[:,[0,1]]],k[T[:,[1,2]]],k[T[:,[2,0]]]]);E=np.concatenate([E,E[:,::-1]])
        for _ in range(it): a_=g_*1.5;np.add.at(a_,E[:,0],g_[E[:,1]]*.5);g_=a_/(np.linalg.norm(a_,axis=1,keepdims=True)+1e-9)
        return g_[k]
    T=np.concatenate([v.A[i['indices']].reshape(-1,3) for i in q[7:9]]).astype(int);Q=F(C);no=v.A[q[0]['attributes']['NORMAL']].astype(float);dn=(sm(nrm(Q,T),9)-nrm(C,T))*[1,1,-1]
    sg=np.sign(((nrm(C,T)*[1,1,-1])*no).sum(1).sum());no=no+dn*sg*ss(.8,1.3,np.hypot((np.abs(C[:,0])-4.15)/3.0,(C[:,1]-144.4)/2.6))[:,None];no/=np.linalg.norm(no,axis=1,keepdims=True)
    M=[v.A[t].astype(float)*[100,100,-100] for t in TG];D=[(F(C+m)-Q)/[100,100,-100] for m in M]
    lz=(np.abs(C[:,0])<1.6)&(np.abs(C[:,1]-138.67)<.05)&(C[:,2]>8.6);Q[lz&(C[:,1]>138.67),1]-=.035;Q[lz&(C[:,1]<138.67),1]+=.035
    kt=np.unique(v.A[q[0]['indices']]);Q[kt,2]-=.55
    Nn=J['nodes'];mv={i:v.wpos(i)+[0,.0075,0] for i,nn in enumerate(Nn) if 'FaceEye' in nn['name']};v.move(mv)
    v.A[ip]=(Q/[100,100,-100]).astype(np.float32);a=J['accessors'][ip];a['min']=v.A[ip].min(0).tolist();a['max']=v.A[ip].max(0).tolist();v.A[q[0]['attributes']['NORMAL']]=no.astype(np.float32)
    for t,d in zip(TG,D): v.A[t]=d.astype(np.float32);J['accessors'][t].update(min=v.A[t].min(0).tolist(),max=v.A[t].max(0).tolist())
    # tekstura: usta, spód nosa, fałd powieki
    ti=v.tex(q[7]['material']);im=v.img(ti).convert('RGB');U=v.A[q[0]['attributes']['TEXCOORD_0']];u=np.unique(v.A[q[7]['indices']]);k=u[Q[u][:,2]>2.5];mp=Map2(Q[k][:, :2],U[k]);cv=Canvas(4096,mp,mp,mp,(1,1,1));cv.im=im.resize((4096,4096),Image.LANCZOS)
    INK=hx('#5a2a26');L=hx('#b9705f')
    cv.fill([(-1.2,142.0),(1.2,142.0),(1.2,139.9),(-1.2,139.9)],hx('#f6d3bd'),.8,45);cv.fill([(.12,142.3),(.45,142.0),(.75,141.4),(.85,140.95),(.40,140.6),(0,140.55),(.08,141.2)],hx('#c98672'),.9,0);cv.stroke([(.12,143.1),(.10,142.3),(.06,141.6)],.05,L,.6,(0,.2));cv.stroke([(-.45,140.62),(0,140.5),(.45,140.62)],.07,INK,.8,(0,0));cv.ell((.55,140.85),(.20,.075),INK,-12,a=.75,mirror=True)
    
    mv=Q[u][(np.abs(Q[u][:,0])<.1)&(np.abs(C[u][:,1]-138.67)<.06)];yb=float(mv[:,1].mean());print('usta y',yb,Q[u][np.argsort(np.abs(C[u][:,1]-138.67)+np.abs(np.abs(C[u][:,0])-1.6))[:3]]);cv.fill([(-2.3,yb+.45),(-1.64,yb+.40),(-1.64,yb-.40),(-2.3,yb-.45)],hx('#f3cfbb'),.8,22);cv.fill([(2.3,yb+.45),(1.64,yb+.40),(1.64,yb-.40),(2.3,yb-.45)],hx('#f3cfbb'),.8,22);cv.fill([(-1.75,yb+.12),(-1.62,yb+.12),(-1.62,yb-.12),(-1.75,yb-.12)],hx('#f3cfbb'),1,4);cv.fill([(1.75,yb+.12),(1.62,yb+.12),(1.62,yb-.12),(1.75,yb-.12)],hx('#f3cfbb'),1,4);cv.fill([(-1.62,yb),(-.95,yb+.32),(-.32,yb+.52),(0,yb+.42),(.32,yb+.52),(.95,yb+.32),(1.62,yb+.02),(.8,yb+.10),(-.8,yb+.10)],hx('#cb7a6e'),.95,0);cv.fill([(-1.5,yb-.10),(1.5,yb-.10),(.95,yb-.45),(.3,yb-.66),(-.3,yb-.66),(-.95,yb-.45)],hx('#e39c8f'),.95,0)
    cv.stroke([(-.6,yb-.82),(0,yb-.9),(.6,yb-.82)],.06,L,.7,(0,0));cv.fill([(-.6,yb-.28),(-.2,yb-.26),(-.15,yb-.36),(-.5,yb-.4)],hx('#fff4ec'),.7)
    pass
    bm=q[4]['material'];J['materials'][bm]['pbrMetallicRoughness']['baseColorFactor']=[.085,.095,.17,1]
    cv.fill([(-2.2,yb),(0,yb+1.0),(2.2,yb),(0,yb-1.0)],185,1,30,tgt='s')
    n=1024;col=cv.im.resize((n,n),Image.BOX);sh=np.asarray(cv.sh.filter(ImageFilter.GaussianBlur(3)).resize((n,n),Image.BOX));v.setimg(ti,col)
    ov={'Face_00_SKIN':dict(tex=np.asarray(col.convert('RGBA')),bias=sh)};return v,ov,dict(twarz=len(T)),None
def make(name,path=None):
    v,ov,info,H=v1() if name=='v1' else full(name);HB=os.path.dirname(os.path.abspath(__file__))+'/';path=path or HB+f'{name}.vrm';v.save(path);pickle.dump(ov,open(HB+f'{name}.pkl','wb'));info['bajty']=os.path.getsize(path);return path,ov,info
