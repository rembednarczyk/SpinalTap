import fs from "fs"; const [f,t,w,n,a,b]=process.argv.slice(2);
const x=JSON.parse(fs.readFileSync(f))[t+"|"+w]; console.log(t,w,"ślizg",x.slizg.join("/"),"skok",x.skok,x.skokGdzie,"deep",JSON.stringify(x.deep));
const p=(v,k=4)=>String(v).padStart(k);
let q=null;
for (const [i,r] of x.rows.entries()) { const v=Math.max(...r.elbows.map((e,k)=>q?Math.hypot(...e.map((c,j)=>c-q.elbows[k][j])):0)); const h=q?r.head-q.head:0; q=r;
 if(i%(n??1)==0&&r.t>=(a??0)&&r.t<=(b??9)) console.log(p(i,3),r.t.toFixed(2),"hips",p(r.hips),"head",p(r.head),p(h.toFixed(1)),"low",p(r.all),"boots",r.feet.map(h=>h[1]).join(),"|h",(r.holds??[]).map(z=>z.toFixed(1)).join(),"palm",r.palm.join(),"wr",r.wrist.join(),"y",r.hands.map(h=>h[1]).join(),"|yaw",r.fingers.map(g=>g.yaw+"("+g.want+","+g.flat+")").join(" "),"clav",r.clav.join(),"el",v.toFixed(1),"fore",r.gapFore.map(g=>g[1]>0?"-"+g[1]+":"+g[2]:g[0]).join(),"hand",r.gapHand.map(g=>g[1]>0?"-"+g[1]:g[0]).join()); }
