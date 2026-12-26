import {readFileSync} from 'node:fs';
const L=JSON.parse(readFileSync('/tmp/claude-0/s/999399459739/scratchpad/p3b3-chosen.json'));
const K=['#ffa410','#ff2470','#00d8f4','#ff3a26','#a04cff'];const f=v=>String(+v.toFixed(2));
const by=new Map();for(const c of L)(by.get(c.x)??by.set(c.x,[]).get(c.x)).push(c);
for(const [x,cs] of by)console.log(`  { x: ${x}, cables: [${cs.map(c=>`[${[...c.a,...c.b].map(f).join(', ')}, ${c.k?K.indexOf(c.k):'null'}]`).join(', ')}] },`);
