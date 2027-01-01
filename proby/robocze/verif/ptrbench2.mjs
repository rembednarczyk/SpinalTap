// model A as described: 8 cylinders with own phase, K partials each, 2 bank resonators + common one
const TAU=2*Math.PI;
function A(N,K,fs){const D=[0,1,2].map(()=>new Float32Array(2048));let w=0,ph=0,s=1;const L=[211,223,331];const y=[0,0,0];const a=Array.from({length:K},(_,k)=>Math.exp(-.25*(k+1)));
return(buf,rpm,thr)=>{const st=rpm/120/fs;for(let n=0;n<buf.length;n++){ph+=st;if(ph>1)ph-=1;s^=s<<13;s^=s>>>17;s^=s<<5;const z=s*4.6e-10;let b0=0,b1=0;
for(let i=0;i<N;i++){let p=ph+i/N;p-=p|0;const e=(1-Math.exp(-60*p))*Math.exp(-9*p);const q=TAU*Math.sqrt(p);let h=0;const c2=2*Math.cos(q);let s0=0,s1=Math.sin(q);for(let k=0;k<K;k++){h+=a[k]*s1;const t=c2*s1-s0;s0=s1;s1=t;}const v=e*h*(1+thr*.3*z);if(i&1)b1+=v;else b0+=v;}
const x=[b0,b1];for(let i=0;i<3;i++){const h=.5*(D[i][(w-L[i]+2048)&2047]+D[i][(w-L[i]-1+2048)&2047]);y[i]=(i===0?b0:i===1?b1:y[0]+y[1])+.6*h;D[i][w]=y[i];}w=(w+1)&2047;buf[n]=y[2];}}}
for(const [N,K] of [[4,4],[8,4],[8,16],[8,100]]){const g=A(N,K,48000),b=new Float32Array(128);for(let i=0;i<3000;i++)g(b,3000,.5);const S=10,B=Math.ceil(48000*S/128),t=performance.now();for(let i=0;i<B;i++)g(b,900+6300*i/B,.8);console.log(N,'cyl',K,'skladowych',((performance.now()-t)/S/10).toFixed(2)+'% rdzenia');}
