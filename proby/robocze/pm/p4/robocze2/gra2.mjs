// Wstawia siatki z g/<w>-gra.json do żywej gry: materiał elewacji gry z dołożonym obrazem malowania (atrybut p4uv, próbnik p4Tex).
import { start, godz, kadr } from './wstaw.mjs'; import { readFileSync } from 'node:fs';
export { start, godz, kadr };
export async function wloz(page,nazwa){
 const d=readFileSync(`g/${nazwa}-gra.json`,'utf8'),tx='data:image/png;base64,'+readFileSync(`g/${nazwa}-tex.png`).toString('base64');
 return page.evaluate(async({d,tx})=>{d=JSON.parse(d);const sc=globalThis.__cam.getScene(),eng=sc.getEngine();for(const m of globalThis.__p4??[]){for(const l of globalThis.__p4cien??[]){const i=l.indexOf(m);if(i>=0)l.splice(i,1);}m.dispose();}globalThis.__p4=[];globalThis.__p4cien=[];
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
   mat.onBindObservable.add((m)=>{const e=mat.getEffect()??m?.subMeshes?.[0]?.effect;if(!e)return;const ch=e._samplers['p4Tex'];if(ch===undefined){globalThis.__p4err='brak kanału';return;}const A=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+ch);gl.bindTexture(gl.TEXTURE_2D,globalThis.__p4tx);if(eng._boundTexturesCache)eng._boundTexturesCache[ch]=null;gl.activeTexture(A);globalThis.__p4ch=ch;});
   mat.onError=(e,er)=>{globalThis.__p4err=String(er).slice(0,1500);};}
  const m=new M('p4-mur',sc),n=d.p.length/3;m.setVerticesData('position',new Float32Array(d.p));m.setVerticesData('normal',new Float32Array(d.n));m.setVerticesData('color',new Float32Array(d.c));m.setVerticesData('uv',new Float32Array(n*2));m.setVerticesData('uv2',new Float32Array(Array.from({length:n*2},(_,i)=>i%2?.3:0)));m.setVerticesData('p4uv',new Float32Array(d.q),false,2);m.setIndices(new Uint32Array(Array.from({length:n},(_,i)=>i)));
  m.material=mat;m.alwaysSelectAsActiveMesh=true;m.isPickable=false;m.receiveShadows=wz.receiveShadows;m.hasVertexAlpha=wz.hasVertexAlpha;m.useVertexColors=wz.useVertexColors;globalThis.__p4.push(m);
  const li=[];for(const T of sc.textures)if(T.renderList&&T.renderList.includes?.(wz)){T.renderList.push(m);globalThis.__p4cien.push(T.renderList);li.push(T.name);}
  return {listy:li,obs:(src._onBindObservable??src.onBindObservable).observers.length,tex:sc.textures.filter(T=>T.renderList).map(T=>T.name+':'+T.renderList.length)};},{d,tx});}
export const blad=(page)=>page.evaluate(()=>[globalThis.__p4err,globalThis.__p4ch,globalThis.__cam.getScene().getMaterialByName?.('p4-mur')?.getEffect?.()?.getCompilationError?.()]);
const v=(x,y,z)=>({x,y,z});
export const KAM={
 p10:{oko:v(326.6,.95,-82.6),cel:v(324.3,9.0,-72.6),fov:42},
 p40:{oko:v(357,.95,-90),cel:v(325,8.4,-72.4),fov:58},
 p40z:{oko:v(357,.95,-90),cel:v(324.2,9.2,-72.5),fov:14},
 pod:{oko:v(325.6,.95,-77.2),cel:v(324.2,9.2,-72.9),fov:58}};
