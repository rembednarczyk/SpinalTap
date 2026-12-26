const {S5,go,sel,A,MAST,cnt,px,inside,ground,mk,sync,pend}=globalThis.api;import {ok} from './p3b3-lib5.mjs';
for(const id of ['346/0','346/1','346/2','333/2','313/2','313/1','313/0','304/2','304/1','304/0','313/3','304/3','369/0'])go(id,0,[],[]);
sync(...pend);
for(const [nm,N,S] of [['369/1',sel(A.N,362,6.3,2.6,5.5,7),sel(A.S,373.5,7.7,2.2,6.2,9.4)],['384',sel(A.N,362,6.3,2.6,5.5,7),sel(A.S,382,7.7,3,6.2,9.4)],['357 dla 369/1',sel(A.N,358,6.3,1.6,5.5,7),sel(A.S,373.5,7.7,2.2,6.2,9.4)]]){const wh={};let good=[];for(let i=0;i<400;i++){const p=N[Math.random()*N.length|0].q,q=S[Math.random()*S.length|0].q;const c=mk([p.x,p.y,p.z],[q.x,q.y,q.z],3,p.n,q.n);if(c.len>34){wh.len=(wh.len??0)+1;continue}const e=ok(c);wh[e]=(wh[e]??0)+1;if(!e)good.push([p.x,p.y,q.x,q.y].map(v=>+v.toFixed(2)).join())}console.log(nm,N.length,S.length,wh,good.slice(0,8).join(' | '))}
process.exit();
