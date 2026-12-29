import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/p4/robocze/lib.mjs';
const v=(x,y,z)=>({x,y,z});
const K=[['wsch',1338.5,v(345,1.6,-84),v(312,12,-86),50],['pod',1340,v(312,1.6,-83),v(309,15.5,-86),70],['klinika',1336.5,v(322,1.7,-76),v(312,13,-88),65],['gra',1342,v(284,2.6,-82),v(312,7,-86),50],['taras',1335,v(332,21,-88),v(314,16,-90),60],['wschroz',1345.3,v(338,1.6,-80),v(302,14,-87),55]];
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/koi2/dist-po','weather=rain&look=full',{godzina:K[0][1]/60,w:1280,h:720});
try{ await g.page.evaluate(async()=>{const s=window.__seki;s.teleport(315,-84,0);s.step(1);for(let i=0;i<400&&!s.citySettled();i++)await new Promise(r=>requestAnimationFrame(r));});
for(const [n,s,oko,cel,fov] of K){ await g.page.evaluate(s=>{const q=window.__seki;q.jump({clock:{seconds:s*60}});q.step(1);},s); await kadr(g.page,{oko,cel,fov},'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/koi/m-'+n+'.png'); console.log(n);} } finally{await g.stop();}
