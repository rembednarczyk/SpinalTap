import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const R=process.argv[2];const rq=createRequire(R+'/package.json');const rz=createRequire(R+'/tools/zdjecia/package.json');
const tryr=(n)=>{for(const r of [rq,rz,createRequire(R+'/e2e/x.js')])try{return r.resolve(n)}catch{}throw new Error(n)};
const vite=await import(pathToFileURL(tryr('vite')).href);
const s=await vite.createServer({root:R,configFile:false,server:{middlewareMode:true,ws:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'});
const T=await s.ssrLoadModule(R+'/packages/engine/src/npr/toon-shader.ts');
const frag=T.TOON_FRAGMENT;await s.close();
const pw=await import(pathToFileURL(tryr('@playwright/test')).href);const chromium=pw.chromium??pw.default.chromium;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();
const out=await p.evaluate((frag)=>{const gl=document.createElement('canvas').getContext('webgl2');const res=[];
 for(const d of [['NEON_AIR','NEON','MAP_GROUND','WATER_MASK','WET_MIRROR'],['NEON_AIR','NEON','FACADE','WET_MIRROR','DUSK'],['NEON_AIR','WET_MIRROR'],['NEON_AIR','NEON','MAP_GROUND','WATER_MASK','WET_MIRROR','WET_MIRROR_LITE']]){
  let src=frag.replace(/texture2D\s*\(/g,'texture(').replace(/varying/g,'in').replace(/gl_FragColor/g,'glFragColor');
  src='#version 300 es\n'+[...d,'UV1','UV2','VERTEXCOLOR'].map(x=>'#define '+x+'\n').join('')+'precision highp float;precision highp sampler2D;out vec4 glFragColor;\n'+src;
  const t=performance.now();const sh=gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(sh,src);gl.compileShader(sh);
  res.push([d.join(' '),gl.getShaderParameter(sh,gl.COMPILE_STATUS),(gl.getShaderInfoLog(sh)||'').slice(0,500),Math.round(performance.now()-t)]);}
 return res;},frag);
console.log(JSON.stringify(out,null,1));await b.close();
