import { start,godz,kadr,wloz,blad,KAM } from './gra2.mjs';
// node zdj.mjs <godzina> <pogoda> <w>x<h> wersja:kamera ...
const [,,go,pog,roz,...L]=process.argv,[w,h]=roz.split('x').map(Number);const g=await start(+go,w,h,pog);
try{let ost='';for(const x of L){const [wr,k]=x.split(':');if(wr!==ost){if(wr!=='dzis')console.log(JSON.stringify(await wloz(g.page,wr)));ost=wr;}await kadr(g.page,k.startsWith('{')?JSON.parse(k):KAM[k],`k/${wr}-${k}-${go}.png`);console.log(x,JSON.stringify(await blad(g.page)).slice(0,+(process.env.DL??200)));}}finally{await g.stop();}
