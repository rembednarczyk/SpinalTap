def plik(f):
    s=[open(f).read()]
    def R(a,b,n=1):
        assert s[0].count(a)==n,(f,s[0].count(a),a[:110]); s[0]=s[0].replace(a,b)
    return s,R,lambda:open(f,'w').write(s[0])
s,R,Z=plik('typy2.mjs')
R("PORECZ=mul(hex('#ffab58'),.34)","PORECZ=mul(hex('#ffab58'),.2)")
R("[u+x,.04,-3+y]","[u+x,(S.dach??0)+.04,-3+y]")
R("S.Lf=d.o.L;","S.Lf=d.o.L;S.dach=d.pol&&L>1?d.pol[4]:0;")
# Wodociąg: lampa między nogami środkowego zbiornika, światło na wspornikach
R("const x=us.length>1?(us.at(-2)+us.at(-1))/2:us[0];lampaPod(S,x,v-.2,WYSIEG-1.6,hex('#ffc27a'),Math.min(1.15,(P1-P0)/3-.06),.75,[Math.min(3,(P1-P0)/2-.2),.42]);","const x=us[us.length>>1],LK=hex('#ffc27a');lampaPod(S,x,v-.2,WYSIEG-1.7,LK,Math.min(1.6,e-.05),.8,[Math.min(4,(P1-P0)/2-.2),.5],1.5);if(S.L>1){for(const z of [-1,1]){const X=x+z*(e-.16);odblask(S,[X,v-.5,WYSIEG-1.4],[X,v-.5,w+e],[X,v-1.7,w+e+.1],[X,v-1.1,WYSIEG-1.5],LK,.55);const q=x+z*(e-.17);odblask(S,[q,v-.5,w+e+.1],[q,v-.5,w+e-.15],[q,.3,w+e-.15],[q,.3,w+e+.1],LK,.4);}}")
# Arkada
R("ax=r(u0,u1,p),h=2.8,z=-1.25;","ax=r(u0,u1,p),h=n===2?3:2.8,z=-1.25;")
R("[[MIOD,.42],[KREM,1]","[[MIOD,.62],[KREM,1]")
R("if(n===3)linia(S,u0-.35,u1+.35,v-.16,.37,m);","if(n===3)linia(S,u0-.35,u1+.35,v-.16,.37,m,.5);")
R("[u0,V+.02,z+.32],MIOD,.34);","[u0,V+.02,z+.32],MIOD,.16);")
R("aureola(S,(x,y)=>[(a+c)/2+x,V+.18,-.8+y*.3]","for(const [x,z2] of [[c,1],[a,-1]]){const X=x+z2*.045,B=(w0,w1,y0,y1)=>{const l=[[X,y0,w1],[X,y0,w0],[X,y1,w0],[X,y1,w1]];S.q(...(z2>0?l:[l[1],l[0],l[3],l[2]]),C);};S.cz('szprosy');const wc=(OT-1.15)/2;for(const d of [-1.45,0,1.45])B(wc+d-.04,wc+d+.04,V+.3,V+(d?3.6:4.1));B(OT+.45,-1.55,V+1.5,V+1.57);B(OT+.45,-1.55,V+2.7,V+2.77);}aureola(S,(x,y)=>[(a+c)/2+x,V+.18,-.8+y*.3]")
# Gołębnik
R("czlek(S,c+.14,y,w+a+.06,1.55,0,-1);","czlek(S,c+.27,y,w+a+.06,1.5,0,-1);aureola(S,(x,y)=>[c+x,(S.dach??0)+.05,w+a+.6+y],Math.min(3.3,L/2-.3),2.4,MIOD,.3);")
# Nawis
R("y=v+.72,Y=v+2.06;","y=v+.46,Y=v+2.2;")
R("czlek(S,A+(B-A)*.3,y,w+.06,1.15,0)","czlek(S,A+(B-A)*.3,y,w+.06,1.5,0)");R("w+.06,1.12,2)","w+.06,1.45,2)");R("w+.06,1.2,1,-1)","w+.06,1.55,1,-1)")
R("hex('#ffb000'),.34,12)","hex('#ffb000'),.5,12)");R(",V-.33,ww-.1+y],q*1.3,.7,hex('#ffb000'),.4)",",V-.33,ww-.1+y],q*1.3,.8,hex('#ffb000'),.6)")
R("[a,v+.7,w+.06],MIOD,.0);","[a,v+.7,w+.06],MIOD,.0);",1)
R("odblask(S,[a,v+.26,w+.06],[b,v+.26,w+.06],[b,v+.7,w+.06],[a,v+.7,w+.06],MIOD,.0);","")
# Kapsuły jaśniej
R("g:[1,.85,.8,.6][s-1]","g:[1.05,1,.95,.8][s-1]")
R("y=yT-3.6,q=2.3,W0=wf-3.4","y=yT-2.3,q=2.3,W0=wf-2.9")
Z()
s,R,Z=plik('zestaw.mjs')
R("const D=C,wys","const D=C,wys",0)
R("const a=.12,D=C,wys=1.15","const a=.12,D=[.13,.12,.165],wys=1.15")
Z()
s,R,Z=plik('scena.js')
R("#define PIETRA .62","#define PIETRA .5")
R("for(let i=0;i<30;i++){const a=pn[Math.floor(r()*pn.length)]","for(let i=0;i<30;i++){const omin=(window.BEZ??[]).includes(i);const a=pn[Math.floor(r()*pn.length)]")
R("S.id++;for(let j=0;j<n;j++){S.R=null;","S.id++;if(omin)continue;for(let j=0;j<n;j++){S.R=null;")
R("sag=.4+r()*.9,c=K[Math.floor(r()*5)]","sag=.4+r()*.9,ci=Math.floor(r()*5),c=K[ci]")
R("if(omin)continue;","if(window.WYP)console.log('kabel',i,ci,a.map(x=>x.toFixed(0)).join(),b.map(x=>x.toFixed(0)).join(),y.toFixed(1),z.toFixed(1),l);if(omin)continue;")
Z()
