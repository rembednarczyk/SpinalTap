const S='/tmp/claude-0/s/999399459739/scratchpad/pm/';
const { gra, kadr } = await import(S+'lib.mjs');
const s={x:319.0634,z:-82.9986,yaw:0.24613}, out=process.argv[2];
const g=await gra('/root/wzor-seki/praca/dist-po','look=full',{godzina:13});
const K=async(n,kat,r,oy,cy,fov,yaw=s.yaw)=>{const y0=await g.page.evaluate(p=>{const q=window.__seki;q.teleport(p.x,p.z,p.yaw);q.step(1);return q.state().player.y},{...s,yaw});
 const w=yaw+kat*Math.PI/180;await kadr(g.page,{oko:{x:s.x+Math.sin(w)*r,y:y0+oy,z:s.z+Math.cos(w)*r},cel:{x:s.x,y:y0+cy,z:s.z},fov,seki:{x:s.x,z:s.z,yaw}},`${out}/${n}.png`);console.log(n,y0)};
try{
 await K('szyja-przod',12,.8,1.5,1.36,30);
 await K('szyja-gora',-35,1.0,1.95,1.33,30);
 await K('cialo-skos',140,2.6,1.5,.95,42);
 await g.page.evaluate(()=>{const q=window.__seki,d=q.session.sim.domain,inv=d.inventory,k=inv.nextUid;q.jump({inventory:{...inv,items:[...inv.items,{uid:`i${k}`,def:'hebi_jacket',rarity:'common',level:1}],nextUid:k+1},equipment:{...d.equipment,torso:`i${k}`,head:null}});q.step(2)});
 await K('hebi-rozgrzewka',30,2.2,1.5,1.05,40);
 await K('hebi-skos',30,2.2,1.5,1.05,40);
 await K('hebi-bok',-80,2.2,1.4,1.05,40);
}finally{await g.stop()}
