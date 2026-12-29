import fs from "fs"; const [f,t,sd,n,a,b]=process.argv.slice(2);
const x=JSON.parse(fs.readFileSync(f))[t+"|nowe"]; const k=sd==="L"?0:1;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.sqrt(dot(a,a));
const off=(p,a,b)=>{const l=sub(b,a);const t=Math.min(1,Math.max(0,dot(sub(p,a),l)/dot(l,l)));return len(sub(p,a.map((v,i)=>v+l[i]*t)))};
for (const [i,r] of x.rows.entries()) if(i%n==0&&r.t>=a&&r.t<=b){const A=r.at,e=r.elbows[k],h=A["C_Hips"]; const f=v=>"("+v.map(z=>z.toFixed(0)).join()+")";
 const m=e.map((v,j)=>(v+A[sd+"_Hand"][j])/2);
 console.log(i,r.t.toFixed(2),"hips",f(h),"hip",f(A[sd+"_UpperLeg"]),"knee",f(A[sd+"_LowerLeg"]),"sh",f(A[sd+"_UpperArm"]),"el",f(e),"wr",f(A[sd+"_Hand"]),"el-hips",len(sub(e,h)).toFixed(0),"el-udo",off(e,A[sd+"_UpperLeg"],A[sd+"_LowerLeg"]).toFixed(0),"mid-hips",len(sub(m,h)).toFixed(0),"mid-udo",off(m,A[sd+"_UpperLeg"],A[sd+"_LowerLeg"]).toFixed(0),"wr",r.wrist[k],"palm",r.palm[k],"y",r.hands[k][1],"fore",r.gapFore[k].join(" "),"hand",r.gapHand[k].join("/"));}
