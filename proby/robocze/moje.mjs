const S='/tmp/claude-0/s/999399459739/scratchpad/pm/';const {gra,kadr}=await import(S+'lib.mjs');
const s={x:319.0634,z:-82.9986,yaw:.24613},g=await gra('/root/wzor-seki/praca/dist-po','look=full',{godzina:13});
const out=process.argv[2];
const G=.7387;
const U=[['skos-l',-.7,1.1,.02,34,0],['skos-p',.7,1.1,.02,34,0],['tyl-l',Math.PI-.8,1.3,.15,34,0],['tyl-p',Math.PI+.8,1.3,.15,34,0],['kolana',.35,1.5,.1,34,-1.05]];
try{for(const [n,a,r,dy,fov,cy] of U){const w=s.yaw+a,y=G+cy;
 await kadr(g.page,{oko:{x:s.x+Math.sin(w)*r,y:y+dy,z:s.z+Math.cos(w)*r},cel:{x:s.x,y,z:s.z},fov,seki:s},`${out}/${n}.png`);console.log(n);}
 await g.page.evaluate(()=>{const q=window.__seki,d=q.session.sim.domain,inv=d.inventory,k=inv.nextUid;q.jump({inventory:{...inv,items:[...inv.items,{uid:`i${k}`,def:'hebi_jacket',rarity:'common',level:1}],nextUid:k+1},equipment:{...d.equipment,torso:`i${k}`,head:null}});q.step(2)});
 const w=s.yaw+Math.PI+.1,r=2.4,k={oko:{x:s.x+Math.sin(w)*r,y:G+.35,z:s.z+Math.cos(w)*r},cel:{x:s.x,y:G-.25,z:s.z},fov:36,seki:s};
 await kadr(g.page,k,`${out}/hebi.png`);console.log('hebi');
}finally{await g.stop()}
