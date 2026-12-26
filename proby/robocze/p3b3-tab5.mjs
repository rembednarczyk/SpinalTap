import {readFileSync,writeFileSync} from 'node:fs';
const C=JSON.parse(readFileSync(process.argv[2]));const f=v=>String(+v.toFixed(2));const by=new Map();for(const c of C){const x=c.id.split('/')[0];(by.get(x)??by.set(x,[]).get(x)).push(c)}
const deg=n=>String(+(Math.atan2(n[1],n[0])*180/Math.PI).toFixed(1));
let t='';for(const [x,cs] of [...by].sort((p,q)=>p[0]-q[0])){cs.sort((p,q)=>(p.k===null)-(q.k===null)||p.b[0]-q.b[0]);t+=`  { x: ${x}, cables: [\n${cs.map(c=>`    [${[...c.a,...c.b].map(f).join(', ')}, ${c.k===null?'null':c.k}, ${deg(c.na)}, ${deg(c.nb)}],\n`).join('')}  ] },\n`}
const p='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/src/renderer/mapcity/lantern-lines.ts';let s=readFileSync(p,'utf8');const i=s.indexOf('  { x: 246, cables'),j=s.indexOf('];\n',i);writeFileSync(p,s.slice(0,i)+t+s.slice(j));console.log(t);
