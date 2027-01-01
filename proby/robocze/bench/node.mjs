import {Modal,Engine,Noise} from './dsp.js';
const t=(name,mk,sec=20)=>{const d=mk(),o=new Float32Array(128);for(let i=0;i<3000;i++)d.process(o);const n=sec*375;const b=[];for(let r=0;r<5;r++){const a=performance.now();for(let i=0;i<n;i++)d.process(o);b.push(performance.now()-a)}b.sort((x,y)=>x-y);console.log(name,(b[2]/(sec*1000)*100).toFixed(3)+'% rdzenia',(b[2]/n*1000).toFixed(2)+' us/blok')};
t('modal 8',()=>new Modal(8));t('modal 32',()=>new Modal(32));t('modal 128',()=>new Modal(128));t('silnik 4 cyl falowodowy',()=>new Engine(4));t('silnik 8 cyl',()=>new Engine(8));t('szum+4 biquad',()=>new Noise(4));
for(const [nm,mk] of [['1 s modal32',()=>new Modal(32)],['1 s szum+4bq',()=>new Noise(4)]]){const a=performance.now();const o=new Float32Array(48000);mk().process(o);console.log('pieczenie',nm,(performance.now()-a).toFixed(1),'ms')}
// alokacja w bloku
