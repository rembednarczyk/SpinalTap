// own minimal pulse + waveguide engine, per-sample JS like in an AudioWorklet
const TAU=2*Math.PI;
class WG{constructor(d){this.n=2048;this.m=2047;this.a=new Float32Array(this.n);this.b=new Float32Array(this.n);this.w=0;this.d=d;this.r0=0;this.r1=0;this.fo=0;this.ro=0;}
 step(fi,ri){const w=this.w,m=this.m,d=this.d,i=d|0,f=d-i;const p=(w-i+2048)&m,q=(p-1)&m;
  const fa=this.a[p]*(1-f)+this.a[q]*f, rb=this.b[p]*(1-f)+this.b[q]*f;
  this.fo=fa*(1-Math.abs(this.r1));this.ro=rb*(1-Math.abs(this.r0));
  this.w=(w+1)&m;this.a[this.w]=fi+rb*this.r0;this.b[this.w]=ri+fa*this.r1;}}
function engine(N,fs){const In=[],Cy=[],Ex=[];for(let i=0;i<N;i++){In.push(new WG(40+i));Cy.push(new WG(30));Ex.push(new WG(60+2*i));}
 const pipe=new WG(200),muf=[0,1,2,3].map(i=>new WG(50+12*i)),out=new WG(40);let ph=0,s=1,lp=0,rm=0;
 return (buf,rpm,thr)=>{const st=rpm/120/fs;for(let n=0;n<buf.length;n++){let fx=0,ri=0,vib=0;
  for(let i=0;i<N;i++){let p=ph+i/N;p-=p|0;const c=Math.cos(2*TAU*p);const si=Math.sin(2*TAU*p);
   const iv=p>.5&&p<.75?si:0,ov=p>.25&&p<.5?-si:0;const sp=p<.1?Math.sin(TAU*p*10)*thr:0;
   s^=s<<13;s^=s>>>17;s^=s<<5;lp+=.2*(s*4.6e-10-lp);
   const a=iv*.1+(1-iv)*.9,b=ov*.1+(1-ov)*.9;const I=In[i],C=Cy[i],X=Ex[i];C.d=30*(1-(c*.5+.5)*.9)+1;I.r0=-.5;I.r1=a;C.r0=a;C.r1=b;X.r0=b;X.r1=-.1;
   I.step(iv*lp,C.ro);ri+=I.ro;C.step(sp+c+I.fo,X.ro);X.step(C.fo,pipe.ro/N);fx+=X.fo;vib+=c+iv+ov+sp;}
  pipe.r0=.1;pipe.r1=.5;pipe.step(fx,rm);rm=0;let fm=0;for(const m of muf){m.r0=.5;m.r1=.5;m.step(pipe.fo/4,out.ro/4);rm+=m.ro;fm+=m.fo;}
  out.r0=.5;out.r1=-.5;out.step(fm,0);ph+=st;if(ph>1)ph-=1;buf[n]=out.fo+.3*ri+.05*vib;}}}
// pulse train (bank mix) + 3 comb resonators
function pulse(N,fs){const D=[0,1,2].map(()=>new Float32Array(2048));let w=0,ph=0,s=1,l=0;const L=[211,223,331];const y=[0,0,0];
 return (buf,rpm,thr)=>{const st=rpm/120/fs*N;for(let n=0;n<buf.length;n++){ph+=st;if(ph>1)ph-=1;s^=s<<13;s^=s>>>17;s^=s<<5;const z=s*4.6e-10;
  const e=Math.exp(-ph*9)*(1-Math.exp(-ph*60));const x=e*(Math.sin(TAU*Math.sqrt(ph))+thr*.3*z);
  for(let i=0;i<3;i++){const h=.5*(D[i][(w-L[i]+2048)&2047]+D[i][(w-L[i]-1+2048)&2047]);y[i]=(i<2?x:y[0]+y[1])+.6*h;D[i][w]=y[i];}w=(w+1)&2047;buf[n]=y[2];}}}
function additive(K,fs){const c=new Float64Array(K).fill(1),d=new Float64Array(K);return(buf,rpm)=>{const b=TAU*rpm/120/fs;for(let n=0;n<buf.length;n++){let y=0;for(let k=0;k<K;k++){const C=c[k],S=d[k];const a=b*(k+1);const sa=a,ca=1-a*a*.5;const nc=C*ca-S*sa;d[k]=C*sa+S*ca;c[k]=nc*(1.5-.5*(nc*nc+d[k]*d[k]));y+=c[k]/(k+1);}buf[n]=y;}}}
function t(name,g,fs,sec=20){const b=new Float32Array(128);for(let i=0;i<4000;i++)g(b,3000,.5);const B=Math.ceil(fs*sec/128);const t0=performance.now();let bad=0;for(let i=0;i<B;i++){g(b,900+6300*(i/B),.8);if(!isFinite(b[5]))bad++;}const dt=performance.now()-t0;console.log(name.padEnd(34),(dt/sec/10).toFixed(2)+'% rdzenia','bad',bad);}
for(const fs of [48000,24000])for(const N of[4,6,8])t(`falowody ${N} cyl ${fs}`,engine(N,fs),fs);
t('impulsy+3 rezonatory 48000',pulse(8,48000),48000);
t('addytywna 60 rzedow 48000',additive(60,48000),48000);
// orders
const ord=(times,g=times.map(()=>1))=>{const r=[];for(let k=1;k<=16;k++){let a=0,b=0;times.forEach((x,i)=>{a+=g[i]*Math.cos(TAU*k*x/720);b+=g[i]*Math.sin(TAU*k*x/720)});r.push((k/2)+':'+(Math.hypot(a,b)/times.length).toFixed(2));}return r.join(' ')};
console.log('I4',ord([0,180,360,540]));console.log('I6/V6 rowno',ord([0,120,240,360,480,600]));console.log('V8 rowno',ord([0,90,180,270,360,450,540,630]));
const fo=[1,8,4,3,6,5,7,2];const left=fo.map((c,i)=>[c,i*90]).filter(x=>x[0]%2).map(x=>x[1]);console.log('crossplane lewy bank',left.join(','),ord(left));
console.log('V8 z kolektorem nierownym (lewy 1, prawy 0.6)',ord(fo.map((c,i)=>i*90),fo.map(c=>c%2?1:.6)));
console.log('I4 cykl 5% rozrzutu',ord([0,180,360,540],[1,.95,1.05,.98]));
console.log('V2 45',ord([0,315]));
