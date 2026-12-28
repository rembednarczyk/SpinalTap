// Wstawia siatki do żywej sceny gry materiałem elewacji; hologram i akwarium własnym shaderem.
import { gra, kadr } from './lib.mjs';
export const HOLO={vertexSource:`precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec4 color;uniform mat4 viewProjection;varying vec3 P;varying vec3 N;varying vec3 C;void main(){P=position;N=normal;C=color.rgb;gl_Position=viewProjection*vec4(position,1.);}`,
fragmentSource:`precision highp float;varying vec3 P;varying vec3 N;varying vec3 C;uniform vec3 cameraPosition;uniform float dzien;uniform float sila;void main(){vec3 V=normalize(cameraPosition-P);float f=abs(dot(normalize(N),V));float d=length(cameraPosition-P);float px=d*.0016;float l=fract(P.y/.11);float pas=mix(.72,step(.30,l),smoothstep(.06,.02,px));float r=smoothstep(.55,.12,f);float a=(.20+.95*r)*pas*(1.-.55*dzien)*sila;gl_FragColor=vec4(C*C*a*1.25+C*a*.12,a);}`};
export const AKW={vertexSource:`precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;attribute vec2 uv2;uniform mat4 viewProjection;varying vec3 P;varying vec3 N;varying vec2 q;varying vec2 R;void main(){P=position;N=normal;q=uv;R=uv2;gl_Position=viewProjection*vec4(position,1.);}`,
fragmentSource:`precision highp float;varying vec3 P;varying vec3 N;varying vec2 q;varying vec2 R;uniform vec3 cameraPosition;uniform float uCzas;uniform float dzien;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float sz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float szum(vec2 p){return .55*sz(p*4.)+.3*sz(p*9.)+.15*sz(p*19.);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float ryba(vec2 p,float f){p.y+=sin(p.x*7.-f*5.)*.02;float c=length(p*vec2(1.,2.5))-.17;vec2 q=p+vec2(.23,0.);float o=max(abs(q.y)*1.2-(.10-q.x*.9)*.5,abs(q.x)-.085);float g=max(abs(p.x+.02)-.07,abs(p.y-.075+p.x*.25)-.03);return min(min(c,o),g);}
void main(){vec3 up=vec3(0,1,0),T=normalize(cross(N,up));vec3 V=normalize(cameraPosition-P);vec3 dl=vec3(dot(-V,T),dot(-V,up),min(dot(-V,N),-.04));float zi=-1./dl.z;float Wx=R.x,Wy=2.2;float los=0.;
vec2 bl=q+dl.xy*zi*.9;float fy=q.y/Wy+.5;float ka=szum(vec2(bl.x*.30+uCzas*.02,bl.y*.2)*3.);
vec3 wn=mix(vec3(.012,.05,.13),vec3(.05,.62,.78),clamp(fy*.8+.30*ss(.50,.56,ka)-.05,0.,1.));
// dno: żwir i zielsko z tyłu
{vec2 z=q+dl.xy*zi*1.5;float g=z.y+Wy*.5-.16-.05*sin(z.x*3.);wn=mix(wn,vec3(.02,.05,.10),step(g,0.));float w=z.y+Wy*.5-(.35+.75*h11(floor(z.x/.42)))*step(.45,h11(floor(z.x/.42)+7.));float lx=abs(fract(z.x/.42)-.5+.12*sin(z.y*5.+uCzas))*.42;wn=mix(wn,vec3(.015,.16,.20),step(w,0.)*step(lx,.045));}
for(int i=6;i>=0;i--){float fi=float(i),s=h11(fi*3.1+2.7),gz=.25+fi*.24;vec2 z=q+dl.xy*zi*gz;float kier=h11(fi*5.7+.3)>.5?1.:-1.;float vk=(.18+.2*s)*kier,L=Wx+1.6;float x=mod(uCzas*vk+(fi+.35*s)*L/7.,L)-L*.5;vec2 p=(z-vec2(x,(h11(fi*9.3+1.)*1.7-.8)*Wy*.30+.06*sin(uCzas+fi)))*vec2(kier,1.)/(1.65+s*.9);float d=ryba(p,uCzas+fi*3.);
 float pl=szum(p*2.2+s*9.);vec3 kr=pl>.50?vec3(1.,.13,.03)*1.35:vec3(1.45,1.32,1.2);kr*=p.y<-.028?.55:1.;float oko=length(p-vec2(.105,.018))-.013;kr=mix(kr,vec3(.02),step(oko,0.));vec3 kk=mix(kr,wn,fi*.09);float tusz=step(abs(d),.0085);wn=mix(wn,kk,step(d,0.));wn=mix(wn,mix(vec3(.01,.012,.03),wn,fi*.09),tusz);wn+=vec3(1.,.25,.08)*.35*exp(-max(d,0.)*16.)*step(0.,d)*(1.-fi*.12);}
vec2 bu=vec2(q.x/.12,q.y/.22-uCzas*1.4);float hb=h11(floor(bu.x)+5.);vec2 fb=vec2(fract(bu.x)-.5,fract(bu.y+hb*7.)-.5)*vec2(.12,.22);wn+=step(.86,hb)*step(abs(length(fb)-.022),.006)*vec3(.4,.9,1.);
float sk=q.x*.8+q.y;float pol=step(.86,fract(sk*.42));wn+=pol*vec3(.04,.07,.10);
gl_FragColor=vec4(wn*(1.-.35*dzien),1.);}`};
export async function start(godzina=22,w=1280,h=720,pogoda='rain'){const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/dist-po',`weather=${pogoda}&look=full,elewacje&crowd=off&traffic=off`,{w,h,godzina});return g;}
export const godz=(page,g)=>page.evaluate((g)=>{const s=window.__seki;s.jump({clock:{seconds:g*3600}});s.step(1);},g);
export async function wstaw(page,lista,{dzien=0,czas=3}={}){ // lista: [{typ:'mur'|'holo'|'akw', d:{p,n,c,i,uv,uv2}}]
 return page.evaluate(({lista,dzien,czas,HOLO,AKW})=>{const sc=globalThis.__cam.getScene();for(const m of globalThis.__p4??[]){m.dispose();}globalThis.__p4=[];
  const wz=sc.meshes.find((m)=>m.name==='map-near-2:-1')??sc.meshes.find((m)=>m.name.startsWith('map-near')),M=wz.constructor,ha=sc.materials.find((m)=>m.name==='street-prop-halos'),SM=ha.constructor;
  const mat=(t)=>{const k='p4-'+t;let m=sc.materials.find((x)=>x.name===k);if(!m){const z=t==='holo'?HOLO:AKW;m=new SM(k,sc,z,{attributes:['position','normal','color','uv','uv2'].filter((a)=>z.vertexSource.includes('attribute')&&new RegExp('attribute \\w+ '+a+';').test(z.vertexSource)),uniforms:['viewProjection','cameraPosition','dzien','uCzas','sila'],needAlphaBlending:t==='holo'});if(t==='holo'){m.alphaMode=ha.alphaMode;m.disableDepthWrite=true;m.backFaceCulling=true;}else m.backFaceCulling=false;}m.setFloat('dzien',dzien);m.setFloat('uCzas',czas);m.setFloat('sila',1);return m;};
  for(const {typ,d} of lista){const m=new M('p4-'+typ,sc);const n=d.p.length/3;m.setVerticesData('position',new Float32Array(d.p));m.setVerticesData('normal',new Float32Array(d.n));if(d.c)m.setVerticesData('color',new Float32Array(d.c));m.setVerticesData('uv',new Float32Array(d.uv??new Array(n*2).fill(0)));m.setVerticesData('uv2',new Float32Array(d.uv2??Array.from({length:n*2},(_,i)=>i%2?.3:0)));m.setIndices(new Uint32Array(d.i));m.material=typ==='mur'?wz.material:mat(typ);m.alwaysSelectAsActiveMesh=true;m.isPickable=false;if(typ==='mur'){m.receiveShadows=wz.receiveShadows;m.hasVertexAlpha=wz.hasVertexAlpha;m.useVertexColors=wz.useVertexColors;}globalThis.__p4.push(m);}
  return globalThis.__p4.length;},{lista,dzien,czas,HOLO,AKW});}
export { kadr };
