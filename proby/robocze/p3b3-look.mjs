import {readFileSync} from 'node:fs';
const D=JSON.parse(readFileSync('/tmp/claude-0/s/999399459739/scratchpad/p3b3-dump.json'));
const on=D.today.filter(c=>c.on);console.log('today on stretch',on.length,'with lanterns',on.filter(c=>c.lanterns).length);
for(const b of D.bl) for(const w of b.walls){const L=Math.hypot(w.b.x-w.a.x,w.b.z-w.a.z);const mx=(w.a.x+w.b.x)/2,mz=(w.a.z+w.b.z)/2;if(L<4||w.blind||Math.abs(w.n[1])<.7||mz<-112||mz>-55)continue;console.log(w.n[1]<0?'N':'S',b.i,b.landmark?'ZAB':'',w.a.x.toFixed(1),w.b.x.toFixed(1),'z',w.a.z.toFixed(1),w.b.z.toFixed(1),'base',b.base,'eave',b.eave,'top',b.top)}
for(let x=245;x<=405;x+=20)console.log(x,D.ground[x-235][40],D.ground[x-235][20]);
