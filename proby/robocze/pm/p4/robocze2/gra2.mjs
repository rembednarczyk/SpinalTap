// Wstawia siatki z g/<w>-gra.json do żywej gry: materiał elewacji gry z dołożonym obrazem malowania (atrybut p4uv, próbnik p4Tex).
import { start, godz, kadr } from './wstaw.mjs'; import { readFileSync } from 'node:fs';
export { start, godz, kadr };
export async function wloz(page,nazwa,{zab=true,ref=true}={}){
 const op=JSON.parse(readFileSync(`g/${nazwa}-opis.json`,'utf8'));
 const d=readFileSync(`g/${nazwa}-gra.json`,'utf8'),tx='data:image/png;base64,'+readFileSync(`g/${nazwa}-tex.png`).toString('base64');
 return page.evaluate(async({d,tx,zab,ref,sila})=>{d=JSON.parse(d);const sc=globalThis.__cam.getScene(),eng=sc.getEngine();for(const m of globalThis.__p4??[]){for(const l of globalThis.__p4cien??[]){const i=l.indexOf(m);if(i>=0)l.splice(i,1);}m.dispose();}globalThis.__p4=[];globalThis.__p4cien=[];
  const wz=sc.meshes.find((m)=>m.name==='map-near-2:-1')??sc.meshes.find((m)=>m.name.startsWith('map-near')),M=wz.constructor,src=wz.material,SM=src.constructor;
  const im=await createImageBitmap(await (await fetch(tx)).blob());const cv=new OffscreenCanvas(im.width,im.height),cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);const px=cx.getImageData(0,0,im.width,im.height).data,W=im.width,H=im.height,fl=new Uint8Array(W*H*4);for(let y=0;y<H;y++)fl.set(px.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);
  const gl=eng._gl,t=gl.createTexture();const st=gl.getParameter(gl.ACTIVE_TEXTURE),ob=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,fl);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LOD,3);gl.bindTexture(gl.TEXTURE_2D,ob);gl.activeTexture(st);globalThis.__p4tx=t;
  let mat=sc.materials.find((x)=>x.name==='p4-mur');
  if(!mat){const sp=src._shaderPath??src.shaderPath;let vs=sp.vertexSource,fs=sp.fragmentSource;
   vs=vs.replace('attribute vec3 normal;','attribute vec3 normal;\nattribute vec2 p4uv;\nvarying vec2 vP4;').replace(/void main\s*\((void)?\)\s*{/,(x)=>x+'\n vP4=p4uv;');
   fs=fs.replace(/varying vec4 vColor;/,'varying @@;\nvarying vec2 vP4;\nuniform sampler2D p4Tex;\nvec4 p4C;').replace(/\bvColor\b/g,'p4C').replace('varying @@;','varying vec4 vColor;').replace(/void main\s*\((void)?\)\s*{/,(x)=>x+'\n p4C=vColor;vec2 p4d1=dFdx(vP4),p4d2=dFdy(vP4);if(vP4.x>=0.0){vec4 q=textureGrad(p4Tex,vP4,p4d1,p4d2);if(q.a<0.5)discard;p4C.rgb*=q.rgb;}');
   const o=src.options;mat=new SM('p4-mur',sc,{vertexSource:vs,fragmentSource:fs},{...o,attributes:[...o.attributes.filter(a=>a!=='p4uv'),'p4uv'],samplers:[...o.samplers.filter(a=>a!=='p4Tex'),'p4Tex'],uniforms:[...o.uniforms],defines:[...o.defines]});
   for(const k of Object.keys(src))if(/^_(floats|ints|uints|colors3|colors4|vectors2|vectors3|vectors4|quaternions|matrices|matrixArrays|matrices3x3|matrices2x2|textures|textureArrays|externalTextures|floatsArrays|colors3Arrays|colors4Arrays|vectors2Arrays|vectors3Arrays|vectors4Arrays|quaternionsArrays|uniformBuffers|textureSamplers|storageBuffers)$/.test(k))mat[k]=src[k];
   mat.sideOrientation=src.sideOrientation;mat.backFaceCulling=false;
   for(const ob of src._onBindObservable?.observers??src.onBindObservable.observers)mat.onBindObservable.add(ob.callback);
   mat.onError=(e,er)=>{globalThis.__p4err=String(er).slice(0,1500);};}
  const m=new M('p4-mur',sc),n=d.p.length/3;m.setVerticesData('position',new Float32Array(d.p));m.setVerticesData('normal',new Float32Array(d.n));m.setVerticesData('color',new Float32Array(d.c));m.setVerticesData('uv',new Float32Array(n*2));m.setVerticesData('uv2',new Float32Array(Array.from({length:n*2},(_,i)=>i%2?(zab?32.3:.3):0)));m.setVerticesData('p4uv',new Float32Array(d.q),false,2);m.setIndices(new Uint32Array(Array.from({length:n},(_,i)=>i)));
  m.material=mat;m.alwaysSelectAsActiveMesh=true;m.isPickable=false;m.receiveShadows=wz.receiveShadows;m.hasVertexAlpha=wz.hasVertexAlpha;m.useVertexColors=wz.useVertexColors;globalThis.__p4.push(m);
  m.onBeforeDrawObservable.add(()=>{globalThis.__p4pt={n:mat._ints?.pointCount??mat._floats?.pointCount,pos:mat._arrays4?.pointPos??mat._vectors4Arrays?.pointPos??Object.keys(mat).filter(k=>mat[k]&&typeof mat[k]==='object'&&'pointPos' in mat[k]),k:Object.keys(mat).filter(k=>mat[k]&&typeof mat[k]==='object'&&('pointColor' in mat[k]||'pointCount' in mat[k]))};const pr=gl.getParameter(gl.CURRENT_PROGRAM),lo=gl.getUniformLocation(pr,'p4Tex');if(!lo)return;const ch=15;gl.uniform1i(lo,15);const A=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+ch);const byl=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,globalThis.__p4tx);gl.bindSampler?.(ch,null);if(eng._boundTexturesCache)eng._boundTexturesCache[ch]=null;gl.activeTexture(A);globalThis.__p4ch=[ch,byl===globalThis.__p4tx,A-gl.TEXTURE0,eng._activeChannel];});
  globalThis.__p4ref=ref;globalThis.__p4sila=sila;if(!globalThis.__p4hook){globalThis.__p4hook=1;sc.onBeforeRenderObservable.add(()=>{const r=globalThis.__p4ref,A=src._vectors4Arrays,A2=src._vectors2Arrays;globalThis.__p4kol=[[...A.pointColor],[...A.pointClip],[...(A2?.pointClipY??[])]];const s=A.pointColor;const noc=src._floats.selfLit>.9;if(!r||!noc)return;r.forEach((r,j)=>{const P=A.pointPos,i=28-4*j,c2=14-2*j;P[i]=r[0];P[i+1]=r[1];P[i+2]=-72.5-r[2];P[i+3]=r[3];s[i]=1;s[i+1]=.86;s[i+2]=.68;s[i+3]=globalThis.__p4sila;A.pointClip[i]=-1e4;A.pointClip[i+1]=-1e4;A.pointClip[i+2]=1e4;A.pointClip[i+3]=1e4;if(A2?.pointClipY){A2.pointClipY[c2]=-1e4;A2.pointClipY[c2+1]=1e4;}});});}
  const li=[];for(const T of sc.textures)if(T.renderList&&T.renderList.includes?.(wz)){T.renderList.push(m);globalThis.__p4cien.push(T.renderList);li.push(T.name);}
  return {listy:li,obs:(src._onBindObservable??src.onBindObservable).observers.length,tex:sc.textures.filter(T=>T.renderList).map(T=>T.name+':'+T.renderList.length)};},{d,tx,zab,sila:op.sila??.85,ref:ref?[op.ref,op.ref2].filter(Boolean):null});}
export const blad=(page)=>page.evaluate(()=>[globalThis.__p4kol,globalThis.__cam.getScene().getMeshByName('p4-mur')?.material?._floats?.selfLit,globalThis.__p4err,globalThis.__p4ch,globalThis.__cam.getScene().getMaterialByName?.('p4-mur')?.getEffect?.()?.getCompilationError?.()]);
const v=(x,y,z)=>({x,y,z});
export const KAM={
 a:{oko:v(329,.95,-82),cel:v(324.6,9.2,-72.6),fov:44},b:{oko:v(320.3,.95,-82),cel:v(324.2,9.2,-72.6),fov:44},c:{oko:v(327.5,.95,-81.5),cel:v(324.6,9.2,-72.6),fov:44},
 p10:{oko:v(326.6,.95,-82.6),cel:v(324.4,9.3,-72.6),fov:34},
 p40:{oko:v(357,.95,-90),cel:v(325,8.4,-72.4)},
 p40z:{oko:v(357,.95,-90),cel:v(324.2,9.2,-72.5),fov:14},
 pod:{oko:v(325.6,.95,-77.2),cel:v(324.2,9.2,-72.9),fov:58}};
const z=(x,y,w)=>v(x,y,-72.5-w);
Object.assign(KAM,{twarz1:{oko:z(324.75,9.9,5.0),cel:z(324.05,10.95,1.3),fov:32},reka1:{oko:z(325.6,8.7,6.2),cel:z(324.95,10.2,2.6),fov:36},
twarz2:{oko:z(324.4,9.5,3.6),cel:z(323.85,10.05,.3),fov:34},reka2:{oko:z(324.9,8.6,3.4),cel:z(324.1,9.6,.5),fov:36},
twarz3:{oko:z(324.5,9.4,4.4),cel:z(323.95,10.05,0),fov:30},reka3:{oko:z(324.6,7.4,4.2),cel:z(324.05,7.95,0),fov:38}});
