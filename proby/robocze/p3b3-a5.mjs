import {A,D,ground,hit} from './p3b3-lib5.mjs';
const m={};for(const q of A.N)if(q.x>345){const k=q.b+' '+q.x.toFixed(2)+','+q.z.toFixed(2);(m[k]??=[]).push(+q.y.toFixed(2))}for(const k in m)console.log(k,m[k].join(' '));
// mast sites before the church
for(const w of D.bl[7]?.walls??[]){}
const ch=D.bl.find(b=>b.i===7);for(const w of ch.walls){if(w.n[1]>-.7)continue;const L=Math.hypot(w.b.x-w.a.x,w.b.z-w.a.z);for(let u=0;u<=L;u+=1)for(const o of [.6]){const x=w.a.x+(w.b.x-w.a.x)*u/L+w.n[0]*o,z=w.a.z+(w.b.z-w.a.z)*u/L+w.n[1]*o;const g=ground(x,z);const b=[];for(let y=g+.3;y<g+9.6;y+=.3){const h=hit([x,y,z],.25);if(h)b.push(h+'@'+(y-g).toFixed(1))}console.log('maszt',x.toFixed(1),z.toFixed(1),g.toFixed(2),b.slice(0,6).join(' '))}}
