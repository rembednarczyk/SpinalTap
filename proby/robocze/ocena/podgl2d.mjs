import { rysunek } from './patronka.mjs';import { writeFileSync } from 'node:fs';
const {w}=rysunek();const h=(c)=>'rgb('+c.map(x=>Math.round(x*255)).join(',')+')';
writeFileSync('p2d.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="700" height="1300" viewBox="-1.05 -3.75 2.1 3.9"><rect x="-2" y="-4" width="5" height="5" fill="#151a36"/>`+w.map(q=>`<polygon points="${q.pts.map(p=>p[0].toFixed(3)+','+(-p[1]).toFixed(3)).join(' ')}" fill="${h(q.kol)}" ${q.obrys?`stroke="#0c0a14" stroke-width="${q.obrys*2}" paint-order="stroke"`:''}/>`).join('')+'</svg>');
