const S='/tmp/claude-0/s/999399459739/scratchpad/pm/';
const { gra, kadr } = await import(S+'lib.mjs');
const g = await gra('/root/wzor-seki/praca/dist-po','look=full',{godzina:13});
const s={x:319.0634,z:-82.9986}, yaw=0.24613, D=process.argv[2];
const U=[['przod',0,.95,1.42,1.38],['tylP',-Math.PI+.75,1.0,1.5,1.36],['tylL',Math.PI-.75,1.0,1.5,1.36],
['V',0],['k-skos',.8,2.2,1.5,1.05],['k-tyl',Math.PI-.5,2.6,1.7,1.0],['k-przod',0,2.2,1.4,1.1]];
try{ for(const [n,a,r,ho,hc] of U){
 if(n==='V'){ await g.page.evaluate(()=>{const q=window.__seki,d=q.session.sim.domain,inv=d.inventory,k=inv.nextUid;q.jump({inventory:{...inv,items:[...inv.items,{uid:`i${k}`,def:'ballistic_vest',rarity:'common',level:1}],nextUid:k+1},equipment:{...d.equipment,torso:`i${k}`,head:null}});q.step(2)});continue}
 const y=await g.page.evaluate(({s,yaw})=>{const q=window.__seki;q.teleport(s.x,s.z,yaw);q.step(1);return q.state().player.y},{s,yaw});
 const w=yaw+a; await kadr(g.page,{oko:{x:s.x+Math.sin(w)*r,y:y+ho,z:s.z+Math.cos(w)*r},cel:{x:s.x,y:y+hc,z:s.z},fov:36,seki:{...s,yaw}},`${D}/moje-${n}.png`);console.log(n,y);
}} finally{await g.stop()}
