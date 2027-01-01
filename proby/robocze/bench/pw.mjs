import './srv.mjs';import {createRequire} from 'module';import {createHash} from 'crypto';
const {chromium}=createRequire('/home/user/SpinalTap/node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core/')('playwright-core');
import fs from 'fs';const h=JSON.parse(JSON.stringify({}));
const exe=process.env.EXE;
const b=await chromium.launch({executablePath:exe,args:['--no-sandbox']});console.log(b.version());const p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:8765/');
const res=await p.evaluate(async()=>{const SR=48000,S=20,out=[];
 const noiseBuf=(c,s=1)=>{const b=c.createBuffer(1,SR*s,SR),d=b.getChannelData(0);let x=7;for(let i=0;i<d.length;i++){x^=x<<13;x^=x>>>17;x^=x<<5;d[i]=x*4.6e-10}return b};
 const run=async(name,build,wk)=>{const ts=[];for(let r=0;r<3;r++){const c=new OfflineAudioContext(2,SR*S,SR);if(wk)await c.audioWorklet.addModule('/wk.js');await build(c);const a=performance.now();await c.startRendering();ts.push(performance.now()-a)}ts.sort((a,b)=>a-b);out.push([name,(ts[1]/(S*10)).toFixed(3)+'%'])};
 const loop=c=>{const s=c.createBufferSource();s.buffer=noiseBuf(c);s.loop=true;s.start();return s};
 await run('pusty',c=>{loop(c).connect(c.destination)});
 await run('40 zrodel buf',c=>{const g=c.createGain();g.connect(c.destination);for(let i=0;i<40;i++){const s=loop(c);s.playbackRate.value=1.01;s.connect(g)}});
 await run('100 osc sine',c=>{const g=c.createGain();g.connect(c.destination);for(let i=0;i<100;i++){const o=c.createOscillator();o.frequency.value=100+i*30;o.start();o.connect(g)}});
 await run('100 osc PeriodicWave',c=>{const g=c.createGain();g.connect(c.destination);const w=c.createPeriodicWave(new Float32Array(64).fill(0.1),new Float32Array(64).fill(0.1));for(let i=0;i<100;i++){const o=c.createOscillator();o.setPeriodicWave(w);o.frequency.value=100+i*30;o.start();o.connect(g)}});
 await run('100 biquad',c=>{const g=c.createGain();g.connect(c.destination);const s=loop(c);for(let i=0;i<100;i++){const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=30;f.frequency.value=100+i*90;s.connect(f).connect(g)}});
 await run('100 biquad z automatyzacja',c=>{const g=c.createGain();g.connect(c.destination);const s=loop(c);for(let i=0;i<100;i++){const f=c.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(200,0);f.frequency.linearRampToValueAtTime(5000,20);s.connect(f).connect(g)}});
 for(const q of[1,2])await run('convolver stereo '+q+' s',c=>{const v=c.createConvolver();const b=c.createBuffer(2,SR*q,SR);b.getChannelData(0).set(noiseBuf(c,q).getChannelData(0));b.getChannelData(1).set(noiseBuf(c,q).getChannelData(0).slice().reverse());v.buffer=b;loop(c).connect(v).connect(c.destination)});
 await run('20 waveshaper bez nadpr.',c=>{const s=loop(c);for(let i=0;i<20;i++){const w=c.createWaveShaper();w.curve=new Float32Array(1024).map((_,i)=>Math.tanh(i/256-2));s.connect(w).connect(c.destination)}});
 await run('20 waveshaper 4x',c=>{const s=loop(c);for(let i=0;i<20;i++){const w=c.createWaveShaper();w.oversample='4x';w.curve=new Float32Array(1024).map((_,i)=>Math.tanh(i/256-2));s.connect(w).connect(c.destination)}});
 await run('20 panner HRTF',c=>{const s=loop(c);for(let i=0;i<20;i++){const w=c.createPanner();w.panningModel='HRTF';w.positionX.value=i-10;s.connect(w).connect(c.destination)}});
 await run('20 panner equalpower',c=>{const s=loop(c);for(let i=0;i<20;i++){const w=c.createPanner();w.panningModel='equalpower';w.positionX.value=i-10;s.connect(w).connect(c.destination)}});
 const w=(k,n,m)=>c=>{for(let i=0;i<m;i++)new AudioWorkletNode(c,'p',{numberOfInputs:0,outputChannelCount:[1],processorOptions:{k,n}}).connect(c.destination)};
 await run('worklet pusty x1',w('nop',0,1),1);await run('worklet pusty x20',w('nop',0,20),1);
 await run('worklet modal32 x1',w('modal',32,1),1);await run('worklet silnik4 x1',w('engine',4,1),1);await run('worklet silnik4 x4',w('engine',4,4),1);await run('worklet szum4bq x1',w('noise',4,1),1);
 // koszt krotkiego uderzenia offline: 1 s, 32 tryby natywnie
 const a=performance.now();{const c=new OfflineAudioContext(1,SR,SR);const s=loop(c);for(let i=0;i<32;i++){const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=30;f.frequency.value=100+i*90;s.connect(f).connect(c.destination)}await c.startRendering()}out.push(['OAC 1 s 32 biquad ms',(performance.now()-a).toFixed(1)]);
 // skrot czystego DSP
 const d=await import('/dsp.js');const hx=async o=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',o.buffer))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
 for(const[k,m]of[['modal',new d.Modal(32)],['silnik',new d.Engine(4)],['szum',new d.Noise(4)]]){const o=new Float32Array(48000);m.process(o);out.push(['sha '+k,await hx(o)])}
 return out});for(const r of res)console.log(...r);
const d=await import('./dsp.js');for(const[k,m]of[['modal',new d.Modal(32)],['silnik',new d.Engine(4)],['szum',new d.Noise(4)]]){const o=new Float32Array(48000);m.process(o);console.log('node sha',k,createHash('sha256').update(new Uint8Array(o.buffer)).digest('hex').slice(0,16))}
await b.close();process.exit()
