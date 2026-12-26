import { KADRY, gra, kadr } from '../pm/lib.mjs';
const v=(x,y,z)=>({x,y,z}), O='/tmp/claude-0/s/999399459739/scratchpad/ocena_p1d2a/';
const z=KADRY.zdobienia, krok=(d)=>{const l=Math.hypot(z.cel.x-z.oko.x,z.cel.z-z.oko.z),dx=(z.cel.x-z.oko.x)/l*d,dz=(z.cel.z-z.oko.z)/l*d;return {...z,oko:v(z.oko.x+dx,z.oko.y,z.oko.z+dz),cel:v(z.cel.x+dx,z.cel.y,z.cel.z+dz)}};
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2a/dist-po','weather=rain&look=full',{godzina:22});
try{
 for(const [n,k] of [['krok05',krok(0.5)],['krok20',krok(2)],['setka',{oko:v(352,1.6,-92),cel:v(362,5,-100),fov:62}],['ulica',{oko:v(300,1.7,-84),cel:v(230,4,-78),fov:62}],['wschod',{oko:v(430,1.7,-95),cel:v(500,5,-95),fov:62}]]){const t=Date.now();await kadr(g.page,k,O+n+'.png');console.log(n,Date.now()-t)}
 await g.page.evaluate(()=>{const s=window.__seki;s.jump({clock:{seconds:13*3600}});s.step(1)});
 await kadr(g.page,z,O+'dzien.png');
}finally{await g.stop()}
