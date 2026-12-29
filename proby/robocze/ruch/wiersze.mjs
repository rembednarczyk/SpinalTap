import fs from "fs"; const [f,t,w,n]=process.argv.slice(2);
const d=JSON.parse(fs.readFileSync(f)); console.log(d[t+"|"+w].slizg, d[t+"|"+w].skokGdzie);
for (const [i,r] of d[t+"|"+w].rows.entries()) if(i%(n??1)==0) console.log(r.t.toFixed(2),"clip",r.clip?.toFixed(2),"low",r.low?.join(),"boots",r.feet.map(h=>h[1]).join(),"hips",r.hips,"holds",r.holds?.map(x=>x.toFixed(2)).join(),"palm",r.palm.join(),"wrist",r.wrist.join(),"handY",r.hands.map(h=>h[1]).join());
