const R='/home/user/SpinalTap/.claude/worktrees/karp/packages/engine/src/renderer/koi-carp/';
const {whiskers,LONG,restFrame,Line}=await import(R+'carp-shape.ts'); const f=await import(R+'carp-flight.ts');
for(const w of whiskers()) console.log(w.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' | '));
for (const s of [-1.5,-1,0,1,2]) console.log(s, restFrame(s).p.map(x=>x.toFixed(2)), restFrame(s).t.map(x=>x.toFixed(2)));
for (const t of [0,.35]) {const n=f.spineAt(LONG+(t?0.05:0),t); console.log(n.slice(0,3).map(q=>[q.p,q.t,q.up].map(v=>v.map(x=>x.toFixed(2)).join(' ')).join(' ; ')));}
