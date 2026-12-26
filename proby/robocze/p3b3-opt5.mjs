import {D,A,lanterns,placed,ok,T0,hits,RAYS,sub} from './p3b3-lib5.mjs';import {px,inside} from './p3b3-cam.mjs';import {readFileSync,writeFileSync} from 'node:fs';
const [,,inp,outp,secs='100',seed='1']=process.argv;let sd=+seed;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const mk=(wa,wb,k,na,nb)=>{const a=[wa[0]+na[0]*.1,wa[1],wa[2]+na[1]*.1],b=[wb[0]+nb[0]*.1,wb[1],wb[2]+nb[1]*.1];const c={wa,wb,a,b,k,na,nb};c.len=Math.hypot(...sub(a,b));c.sag=.35+.035*c.len;return c};
const C={};for(const o of JSON.parse(readFileSync(inp)))C[o.id]=Object.assign(mk(o.a,o.b,o.k,o.na,o.nb),{id:o.id});
const fanOf=id=>id.split('/')[0];
for(const id in C){const c=C[id];placed.length=0;const e=ok(c);if(e){console.log('zły sam',id,e);c.bad=1}c.h=hits(c)}
// wishes: N [x, y, weight y, rx, ymin], S [x, y, weight y, rx, ymin]
const W={'276/0':[[274,7.9,.2,1.5,6],[269.6,7.9,.2,2,6]],'276/1':[[275,8.2,.2,1.5,6],[276,7.9,.2,2,6]],'276/2':[[275.7,7.6,.2,1.5,6],[294,7,.2,2,5.6]],'286/0':[[285.4,8.2,.3,2,6.8],[278,8.5,.3,2,7]],'286/1':[[287,8.7,1,2.5,8.1],[295,8,.3,2.5,6.5]],
'296/0':[[297,7.6,.3,2,6],[296,7,.2,2.6,5.3]],'296/1':[[297,7.6,.3,2,6],[299.5,7,.2,2.6,5.3]],'296/2':[[298.5,7.6,.3,2,6],[304,7,.2,2.6,5.3]],
'304/0':[[304.3,8.5,.7,2.2,7.4],[302,8.5,.5,3.5,7]],'304/1':[[304.8,8.5,.7,2.2,7.4],[308,8.5,.5,3,7]],'304/2':[[305,8.5,.7,2.2,7.4],[314,8.5,.5,3,7]],'304/3':[[304.4,7.5,.1,2.2,5.6],[297,7.6,.1,3,6]],
'313/0':[[313,8.6,.7,2.2,7.7],[312.5,8.6,.5,3,7.4]],'313/1':[[313.3,8.6,.7,2.2,7.7],[318.6,8.6,.5,3,7.6]],'313/2':[[313.8,8.6,.7,2.2,7.7],[324.8,8.6,.5,2.2,7.6]],'313/3':[[312.8,7.5,.1,2.2,5.6],[306.5,7.6,.1,3,6]],
'323/0':[[324,8.4,.3,2,7],[320.6,7.6,.2,2,6]],'323/1':[[324.5,7.7,.3,2,6],[325,8.2,.2,2,6]],'323/2':[[326,6.5,.2,2,5.5],[328.5,6,.2,2,5.3]],'323/3':[[324.5,7,.1,2,5.5],[333.5,6.5,.1,2,5.3]],
'333/0':[[332.2,6.8,.2,1.5,5.5],[329.1,6,.2,2,5.3]],'333/1':[[332,7.4,.2,1.5,5.5],[332.4,7,.2,2,5.3]],
'346/1':[[353.4,6.8,.3,1.6,5.5],[353,6.5,.4,1.4,5.3]],'346/2':[[355,6.3,.3,1.6,5.5],[356.6,6.3,.3,1.4,5.3]],
'357/0':[[356.5,6.6,.2,2,5.5],[350.5,6.8,.2,2.5,5.3]],'357/1':[[357,6.6,.2,2,5.5],[357,6.8,.2,2.5,5.3]],'357/2':[[356.8,6.6,.2,2,5.5],[366.5,8,.2,2.5,6]],
'369/0':[[361.9,6.4,.2,2.7,5.5],[368.5,8,.4,2,5.6]],'369/1':[[362.3,6.4,.2,2.7,5.5],[372,8,.4,2.5,5.6]],'369/2':[[362.5,6.4,.2,2.7,5.5],[376,8,.4,2.5,5.6]],
'384/0':[[362.6,6.4,.2,2.7,5.5],[380.8,7.8,.4,3,5.6]],'384/1':[[363,6.4,.2,2.7,5.5],[384.2,7.8,.4,3,5.6]],'384/2':[[363.5,6.6,.2,2.7,5.5],[388,7.8,.4,3,5.6]],
'402/0':[null,[394.8,6.8,.2,2,5.3]],'402/1':[null,[402.2,6.8,.2,2,5.3]],'402/2':[null,[407.5,7.8,.2,1.5,5.3]]};
const pick=(L,w)=>L.filter(q=>Math.abs(q.x-w[0])<=w[3]&&q.y>=w[4]);
const P={};for(const id in W){if(!C[id])continue;P[id]=[W[id][0]?pick(A.N,W[id][0]):[{x:C[id].wa[0],y:C[id].wa[1],z:C[id].wa[2],n:C[id].na}],pick(A.S,W[id][1])]}
const TB=[4.456,5.7,2.115,6.171,3.359,6.158,3.092,3.585,.947];
const pos=(c)=>{const w=W[c.id];if(!w)return 0;const f=(p,q)=>q?Math.abs(p[0]-q[0])*.35+Math.abs(p[1]-q[1])*q[2]:0;return f(c.a,w[0])+f(c.b,w[1])};
const sky=c=>c.k===null?0:c.l.map(p=>px('zdobienia',p)).filter(q=>inside(q)&&q[1]<290&&q[0]<500).length;
const high=c=>c.k===null?0:c.l.map(p=>px('mega',p)).filter(q=>inside(q)&&q[1]<200).length;
const cnt=new Uint8Array(RAYS.length);for(const id in C)for(const r of C[id].h)cnt[r]++;for(const id in C){C[id].sky=sky(C[id]);C[id].pos=pos(C[id])+(C[id].bad?99:0);C[id].high=high(C[id])}
const J=(full)=>{const g=new Float64Array(37);for(let i=0;i<cnt.length;i++)if(cnt[i])g[RAYS[i].g]+=RAYS[i].w;let j=0;const inc=[];for(let h=0;h<9;h++){let s=0;for(let d=0;d<4;d++)s+=g[h*4+d]*3600;s=s/4-TB[h];inc.push(s);j+=Math.max(0,s-1.2)**2*8+Math.max(0,s)*.5}j+=Math.max(0,inc.reduce((a,b)=>a+b)/9+.45)*25;const rods=g[36]*2000;j+=Math.max(0,rods-RODS)*.5;let sk=0,hi=0,p=0;const cs=Object.values(C);for(const c of cs){sk+=c.sky;hi+=c.high;p+=c.pos}j+=Math.max(0,9-sk)*3+hi*2+p;return full?{j,inc:inc.map(x=>+x.toFixed(1)),rods,sk,hi,p,tot:inc.reduce((a,b)=>a+b)/9}:j};
const RODS=+(process.env.RODS??38);console.log(JSON.stringify(J(1)));
const fan=(c)=>{for(const id in C){if(id===c.id||fanOf(id)!==fanOf(c.id))continue;const o=C[id];if(Math.abs(o.a[0]-c.a[0])>=3.1)return false;if(o.k!==null&&c.k!==null&&Math.abs(o.b[0]-c.b[0])<=3.02)return false}return true};
const t0=Date.now();const ids=Object.keys(P);let cur=J();let step=0;while(Date.now()-t0<secs*1000){const id=ids[rnd()*ids.length|0];const c=C[id];const [N,S]=P[id];if(!N.length||!S.length)continue;placed.length=0;for(const k in C)if(k!==id)placed.push(C[k]);for(const r of c.h)cnt[r]--;let best=null,bj=cur;for(let t=0;t<30;t++){const local=rnd()<.5;const n0=local?N.filter(q=>Math.hypot(q.x-c.a[0],q.y-c.a[1])<.8):N,s0=local?S.filter(q=>Math.hypot(q.x-c.b[0],q.y-c.b[1])<.8):S;const p=n0[rnd()*n0.length|0],q=s0[rnd()*s0.length|0];if(!p||!q)continue;const d=Object.assign(mk([p.x,p.y,p.z],[q.x,q.y,q.z],c.k,p.n,q.n),{id});if(d.len>33.8||!fan(d))continue;d.pos=pos(d);if(ok(d))continue;d.h=hits(d);d.sky=sky(d);d.high=high(d);for(const r of d.h)cnt[r]++;C[id]=d;const j=J();for(const r of d.h)cnt[r]--;if(j<bj-1e-6){bj=j;best=d}}C[id]=best??c;for(const r of C[id].h)cnt[r]++;cur=bj;step++}
console.log(step,JSON.stringify(J(1)));writeFileSync(outp,JSON.stringify(Object.values(C).map(({id,wa,wb,k,na,nb})=>({id,a:wa,b:wb,k,na,nb}))));
for(const k of ['zdobienia'])console.log(JSON.stringify(Object.values(C).filter(c=>c.sky).map(c=>[c.id,c.sky])));
