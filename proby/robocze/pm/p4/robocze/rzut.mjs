import * as K from './karp.mjs';import * as P from './patronka.mjs';import fs from 'fs';
fs.writeFileSync('rzut.json',JSON.stringify([K.holo().s,P.holo().s].map(s=>({p:s.d.p,i:s.d.i}))));
