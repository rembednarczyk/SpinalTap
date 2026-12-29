// tab.mjs <pomiar.json> <ruch> <co> [od] [do]
import fs from "fs";const [f,t,w,n=1,a=-1,b=99]=process.argv.slice(2);const d=JSON.parse(fs.readFileSync(f))[t+"|"+w];const o=JSON.parse(fs.readFileSync("/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/org.json"));
const c={"wstawanie-ogluszony":"gettingUp","wstawanie-powalony":"standUp",przewrot:"dodgeRoll"}[t];
const bend=(s,e,h)=>{const u=e.map((v,i)=>v-s[i]),x=h.map((v,i)=>v-e[i]);const l=v=>Math.hypot(...v);return Math.acos(Math.max(-1,Math.min(1,u.reduce((q,v,i)=>q+v*x[i],0)/l(u)/l(x))))*57.3};
const F=(v,p=0)=>v.toFixed(p).padStart(p?5:4);let prev=null;console.log(t,w,"skok",d.skok,d.skokGdzie,"poślizg",d.slizg.join("/"),"µs",d.us);
console.log("  t  clip | hips (org) Δ | head (org) Δ dHead | łokieć L R (org) | nadg L R | dłoń° L R | dłońY L R | holds | ręka xz L | R | od bioder L R (org)");
d.rows.forEach((r,i)=>{const p=prev;prev=r;if(i%n||r.t<a||r.t>b)return;const g=r.clip==null?null:o[c].reduce((q,x)=>Math.abs(x.t-r.clip)<Math.abs(q.t-r.clip)?x:q);
const el=["L","R"].map((k,j)=>bend(r.at[k+"_UpperArm"],r.elbows[j],r.at[k+"_Hand"]));const H=r.at.C_Hips;const dist=(h,q)=>Math.hypot(h[0]-q[0],h[2]-q[2]);
console.log(F(r.t,2),g?F(r.clip,2):"  - ","|",F(r.hips),g?F(g.Hips[1])+F(r.hips-g.Hips[1]):"","|",F(r.head),g?F(g.Head[1])+F(r.head-g.Head[1]):"",p?F(r.head-p.head,1):"","|",el.map(v=>F(v)).join(""),g?"("+g.elbow.map(v=>F(v)).join("")+")":"","|",r.wrist.map(v=>F(v)).join(""),"|",r.palm.map(v=>F(v)).join(""),"|",r.hands.map(h=>F(h[1],1)).join(""),"|",r.holds?r.holds.map(v=>F(v,1)).join(""):"","|",["L","R"].map(k=>F(r.at[k+"_Hand"][0])+","+F(r.at[k+"_Hand"][2])).join(" "),"|",["L","R"].map(k=>F(dist(r.at[k+"_Hand"],H))).join(""),g?"("+["Left","Right"].map(k=>F(dist(g[k+"Hand"],g.Hips))).join("")+")":"")});
