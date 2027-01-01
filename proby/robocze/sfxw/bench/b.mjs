const fs=48000,B=128;
function bank(N){const c=new Float32Array(N),r=new Float32Array(N),g=new Float32Array(N),y1=new Float32Array(N),y2=new Float32Array(N);
for(let i=0;i<N;i++){const f=80+i*12000/N,d=3+0.004*f,R=Math.exp(-d/fs);c[i]=2*R*Math.cos(2*Math.PI*f/fs);r[i]=R*R;g[i]=1/N}
return (inp,out)=>{out.fill(0);for(let k=0;k<N;k++){let a=y1[k],b=y2[k];const C=c[k],Q=r[k],G=g[k];for(let n=0;n<B;n++){const y=C*a-Q*b+G*inp[n];b=a;a=y;out[n]+=y}y1[k]=a;y2[k]=b}}}
for(const N of [50,200,800]){const f=bank(N),i=new Float32Array(B),o=new Float32Array(B);const blocks=375*10;
for(let j=0;j<2000;j++){i[0]=j%100?0:1;f(i,o)}
const t=performance.now();for(let j=0;j<blocks;j++){i[0]=j%100?0:1;f(i,o)}const ms=performance.now()-t;
console.log('modes',N,'% of one core realtime',(ms/10000*100).toFixed(2))}
// one-shot gunshot render 48k, 1.2 s: friedlander + nwave + 2 noise bands + 12 modes
function shot(){const n=Math.floor(fs*1.2),o=new Float32Array(n);let l1=0,l2=0,h=0;const m=[];for(let i=0;i<12;i++)m.push([2*0.999*Math.cos(2*Math.PI*(700+i*410)/fs),0.998,0,0]);
for(let i=0;i<n;i++){const t=i/fs;const w=Math.random()*2-1;let x=(1-t/0.0006)*Math.exp(-1.2*t/0.0006);l1+=0.2*(w*Math.exp(-t/0.05)-l1);l2+=0.03*(w*Math.exp(-t/0.35)-l2);let s=x+l1+l2;const e=i>480&&i<490?1:0;for(const q of m){const y=q[0]*q[2]-q[1]*q[3]+e*0.1;q[3]=q[2];q[2]=y;s+=y}o[i]=Math.tanh(s)}return o}
for(let i=0;i<10;i++)shot();const t=performance.now();for(let i=0;i<50;i++)shot();console.log('offline shot 1.2 s, ms each',((performance.now()-t)/50).toFixed(2))
