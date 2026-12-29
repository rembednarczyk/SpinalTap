import fs from "fs"; const [f,t,w,n]=process.argv.slice(2);
const d=JSON.parse(fs.readFileSync(f)); const x=d[t+"|"+w]; console.log(t,"ślizg",x.slizg.join("/"),"skok",x.skok,x.skokGdzie,"oryg",x.skokOryginalu);
for (const [i,r] of x.rows.entries()) if(i%(n??1)==0&&r.holds&&Math.max(...r.holds)>0) console.log(r.t.toFixed(2),r.clip?.toFixed(2),"hips",r.hips,"h",r.holds?.map(x=>x.toFixed(1)).join(),"palm",r.palm.join(),"wr",r.wrist.join(),"y",r.hands.map(h=>h[1]).join(),"L",r.hands[0][0]-60|0,r.hands[0][2]|0,"R",r.hands[1][0]|0,r.hands[1][2]|0);
