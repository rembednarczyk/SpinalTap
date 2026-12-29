import fs from "fs";const r=JSON.parse(fs.readFileSync(process.argv[2]))["wstawanie-powalony|nowe"].rows;const f=v=>v.map(n=>n.toFixed(0)).join(",");
console.log(r.filter((x,i)=>i%3==0&&x.t>=1.4&&x.t<4.6).map(x=>{const X=x.at.C_Hips;return `${x.t.toFixed(1)} b ${f(X)} st ${x.feet.map(q=>f([q[0]%1000>500?q[0]%1000-1000:q[0]%1000,q[1],q[2]])).join(" ")}`}).join("\n"));
