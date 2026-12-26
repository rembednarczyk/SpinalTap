import {lanterns} from './p3b3-lib5.mjs';import {K,px} from './p3b3-cam.mjs';import {readFileSync,writeFileSync} from 'node:fs';
K.kurt50={o:{x:329,y:1.6,z:-87},c:{x:378,y:8,z:-96.5},f:40,p:0};
const C=JSON.parse(readFileSync(process.argv[2]??'p3b3-v9.json'));const out={};for(const k of ['kurt50','mega']){out[k]=[];for(const c of C){if(c.k===null)continue;const a=[c.a[0]+c.na[0]*.1,c.a[1],c.a[2]+c.na[1]*.1],b=[c.b[0]+c.nb[0]*.1,c.b[1],c.b[2]+c.nb[1]*.1];const d={a,b,sag:.35+.035*Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])};for(const q of lanterns(d)){const p=px(k,q);if(p&&p[0]>-20&&p[0]<1300&&p[1]>-20&&p[1]<740)out[k].push([...p,c.id,c.k])}}}
writeFileSync('p3b3-lamp.json',JSON.stringify(out));
