s=open('scena.js').read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1,('BRAK',a[:90]); s=s.replace(a,b,n)
R("import {DOMY,zbuduj} from './typy.mjs';","import {DOMY,KATALOG,TYPY,zbuduj} from './typy2.mjs';")
# czytelny neon gzymsu (w grze to rura neonu)
R("[q[0],y+.06,q[1]],[p[0],y+.06,p[1]],hex(inf.accent)","[q[0],y+.1,q[1]],[p[0],y+.1,p[1]],hex(inf.accent)")
R("/** Zwieńczenia z projektu P3a","""/** Bryła zastępcza karpia z P4: 6,4 m, między szczytami, na krawędzi dachu. */
const karp=(S)=>{const d=INF.w66330644,f=d.fronts.reduce((a,b)=>b.len>a.len?b:a);S.L=2;S.rama([f.a[0],-f.a[1]],[(f.b[0]-f.a[0])/f.len,-(f.b[1]-f.a[1])/f.len],[f.n[0],-f.n[1]],d.top);S.cz('karp');const P=[[0,.12],[.5,.5],[1.2,.82],[2.2,.98],[3.3,.86],[4.3,.55],[5,.28]],K=([u,r],i)=>{const z=i/10*Math.PI*2;return [7.6+u,2.35+Math.sin(z)*r+Math.sin(u*.9)*.18,-.75+Math.cos(z)*r*.55];};for(let j=0;j+1<P.length;j++)for(let i=0;i<10;i++)S.q(K(P[j],i),K(P[j],i+1),K(P[j+1],i+1),K(P[j+1],i),(j+i)%4===1?[.75,.72,.7]:[.85,.32,.12],{k:1,g:.62,licz:0,w:false});for(const s of [1,-1])S.plyta2([[12.5,2.3,-.75],[14.1,2.3+s*1.15,-.7],[13.5,2.3,-.75]],[.85,.35,.15],{k:1,g:.55,licz:0});S.plyta2([[9.4,3.3,-.75],[11.4,3.1,-.75],[10.9,4,-.75],[9.9,4.1,-.75]],[.85,.35,.15],{k:1,g:.55,licz:0});S.cz('linka');for(const u of [9.2,11.8])S.belka([u,.1,-.9],[u,1.6,-.8],.05,.05,[.05,.05,.06]);S.R=null;};
const katalog=(S)=>KATALOG.map((k)=>{const a=S.pos.length/3;S.L=k.L??1;const H=9,D=Math.max(k.D,6)+(k.typ==='kapsuly'?6:0),pl=['#d7b289','#bcb2a0','#9fb4c8','#c7a3b5'][k.i%4],c=hex(pl),R=[[1000,0],[1000+k.W,0],[1000+k.W,-D],[1000,-D]];S.R=null;for(let i=0;i<4;i++){const p=R[i],q=R[(i+1)%4];S.id++;S.okna(p,q,0,H-.7,c,{bay:2.9,st:2.8,s:.2,g:i});S.q([p[0],H-.7,p[1]],[q[0],H-.7,q[1]],[q[0],H,q[1]],[p[0],H,p[1]],mul(c,1.1));}S.id++;S.q([1000,H,0],[1000+k.W,H,0],[1000+k.W,H,-D],[1000,H,-D],[.085,.08,.105]);S.rama([1000,0],[1,0],[0,1],H);S.Lf=k.W;TYPY[k.typ](S,k.m,k.o);S.R=null;return [a,S.pos.length/3];});
/** Zwieńczenia z projektu P3a""")
R("nowe=new Sklad(),wie=","nowe=new Sklad(),sred=new Sklad(),dal=new Sklad(),kat=new Sklad(),wie=")
R("osob={},LOD=window.LOD??2;","osob={};")
R("dom(nowe,{...b},{skrzynie:false,bliski:true});korony(nowe,b.id);for(const d of DOMY)if(d.id===b.id)zbuduj(nowe,d,INF[d.id],LOD);nowe.R=null;osob[b.id]={dzis:[z,dzis.pos.length/3],nowe:[y,nowe.pos.length/3]};}","osob[b.id]={dzis:[z,dzis.pos.length/3]};for(const [n,Q,L] of [['nowe',nowe,2],['sred',sred,1],['dal',dal,0]]){const y=Q.pos.length/3;dom(Q,{...b},{skrzynie:false,bliski:true});korony(Q,b.id);if(b.id==='w66330644')karp(Q);for(const d of DOMY)if(d.id===b.id)zbuduj(Q,d,INF[d.id],L);Q.R=null;osob[b.id][n]=[y,Q.pos.length/3];}}")
R("const z=dzis.pos.length/3,y=nowe.pos.length/3;","const z=dzis.pos.length/3;")
R(" WIEZE(wie);"," const KZ=katalog(kat);WIEZE(wie);")
R("nowe:siatka(nowe,m),","nowe:siatka(nowe,m),sred:siatka(sred,m),dal:siatka(dal,m),kat:siatka(kat,m),")
R("M.dzis.visible=k.co==='dzis';M.nowe.visible=k.co==='nowe';","for(const c of ['dzis','nowe','sred','dal','kat'])M[c].visible=k.co===c;if(k.co==='kat'){const [a,b]=KZ[k.kat];M.kat.geometry.setDrawRange(a,b-a);}")
R("for(const c of ['dzis','nowe']){M[c].geometry","for(const c of ['dzis','nowe','sred','dal']){M[c].geometry")
R("if(k.solo){const [a,b]","if(k.solo&&k.co!=='kat'){const [a,b]")
open('scena.js','w').write(s)
s=open('typy2.mjs').read()
s=s.replace("golebnik:[2,3,4.6,4.6]","golebnik:[2,3,5,5]").replace("['golebnik',2,4.8,6.5]","['golebnik',2,5.2,6.5]").replace("['kapsuly',2,5.2,5]","['kapsuly',2,6,5]")
s=s.replace("Z.maszt(S,u0+.4,w0+.4,rise-.05,6);Z.maszt(S,u1-.4,w0+.4,rise-.05,4);","Z.maszt(S,u0+.9,w0+.4,rise-.05,6);Z.maszt(S,u1-.9,w0+.4,rise-.05,4);").replace("Math.cos(z)*1.5,q[1]+Math.sin(z)*1.25","Math.cos(z)*1.4,q[1]+Math.sin(z)*1.2")
open('typy2.mjs','w').write(s)
import json,math
# kadry: gracz stoi na chodniku (-0,75), oczy 1,5 m wyżej, 80 stopni w poziomie
F=50.5
def cam(plik,p,c,**k): return dict({'plik':plik,'w':1280,'h':720,'poz':p,'cel':c,'fov':F,'przes':0,'co':'nowe','noc':1},**k)
def pit(p,az_to,deg):
    dx,dz=az_to[0]-p[0],az_to[1]-p[2];l=math.hypot(dx,dz);return [az_to[0],p[1]+math.tan(math.radians(deg))*l,az_to[1]]
O=.75
ST={'zach':([330,O,-84.5],[290,-78]),'wsch':([300,O,-82.5],[345,-88.5]),'koi':([312.5,O,-75.5],[316,-94]),'kl':([318,O,-90.5],[323.5,-72.5])}
K=[]
for n,(p,t) in ST.items():
    for d in (0,15): K.append(cam(f'n-{n}-{d}',p,pit(p,t,d)))
    K.append(cam(f't-{n}-15',p,pit(p,t,15),co='dzis')); K.append(cam(f's-{n}-15',p,pit(p,t,15),co='sred'))
json.dump(K,open('k1.json','w'))
