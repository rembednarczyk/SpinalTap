const S='/tmp/claude-0/s/999399459739/scratchpad/pm/';
const { gra, kadr } = await import(S+'lib.mjs');
const g = await gra('/root/wzor-seki/praca/dist-po','look=full',{godzina:13});
const s={x:319.0634,z:-82.9986}, Y=0.24613, P=-0.6812680774654837;
// name, yaw of Seki, angle of camera relative to facing, r, eye h, target h, fov
const U=[['przod',Y,0,2.9,1.0,.82,36],['tyl',Y+Math.PI,Math.PI,2.9,1.15,.82,36],['bok',Y+Math.PI/2,Math.PI/2+0.0,2.9,1.0,.82,36],['nogi',Y,0.5,1.5,.6,.4,36],['glowabok',Y-Math.PI/2,-Math.PI/2,1.0,1.42,1.40,30],['trzytyl',Y+Math.PI*.8,Math.PI*.8,1.8,1.6,1.1,40]];
try{ for(const [n,yaw,a,r,ho,hc,fov] of U){
 const w=Y; // camera always on the same side of the square
 const sy=Y-a;
 await kadr(g.page,{oko:{x:s.x+Math.sin(w)*r,y:P+ho,z:s.z+Math.cos(w)*r},cel:{x:s.x,y:P+hc,z:s.z},fov,seki:{...s,yaw:sy}},`${process.argv[2]}/${n}.png`);console.log(n);
}} finally{await g.stop()}
