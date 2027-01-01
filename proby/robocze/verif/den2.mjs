import {Modal} from '../bench/dsp.js';
const m=new Modal(32);const o=new Float32Array(48000);m.process(o);m.g.fill(0);
for(let s=1;s<=230;s++){const a=performance.now();m.process(o);const t=performance.now()-a;if(s%15==0||s<3)console.log('s',s,t.toFixed(2)+' ms','|y1|',Math.abs(m.y1[3]).toExponential(1))}
