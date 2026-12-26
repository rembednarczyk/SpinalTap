import re
def plik(f):
    s=[open(f).read()]
    def R(a,b,n=1):
        assert s[0].count(a)==n,(f,s[0].count(a),a[:110]); s[0]=s[0].replace(a,b)
    return s,R,lambda:open(f,'w').write(s[0])
# ── skład: barwa i jasność na wierzchołek (barwa może być funkcją punktu domu) ──
s,R,Z=plik('sklad.mjs')
R("P.forEach((q,i)=>{this.pos.push(...q);this.nor.push(...(o.n??n));this.col.push(...col);this.aux.push(o.k??0,(this.id*0.137)%1,o.s??0,o.g??1);","const W=[a,b,c],K=typeof col==='function'?W.map(q=>col(q)):[col,col,col],G=Array.isArray(o.g)?o.g:[o.g??1,o.g??1,o.g??1];P.forEach((q,i)=>{this.pos.push(...q);this.nor.push(...(o.n??n));this.col.push(...K[i]);this.aux.push(o.k??0,(this.id*0.137)%1,o.s??0,G[i]);")
R("this.jasn+=s*(o.g??1)*(col[0]*.3+col[1]*.59+col[2]*.11);","this.jasn+=s*(G[0]+G[1]+G[2])/3*K.reduce((t,c)=>t+(c[0]*.3+c[1]*.59+c[2]*.11)/3,0);")
R("this.tri(a,b,c,col,{...o,uv:u&&[u[0],u[1],u[2]]});this.tri(a,c,d,col,{...o,uv:u&&[u[0],u[2],u[3]]});","const g=Array.isArray(o.g)?o.g:null;this.tri(a,b,c,col,{...o,uv:u&&[u[0],u[1],u[2]],g:g?[g[0],g[1],g[2]]:o.g});this.tri(a,c,d,col,{...o,uv:u&&[u[0],u[2],u[3]],g:g?[g[0],g[2],g[3]]:o.g});")
Z()
# ── scena: poświata = siatka szyldów gry (dodawana, gaśnie w dzień) ──
s,R,Z=plik('scena.js')
R("vU=uvw;vC=cien*vec4(position+normal*.08,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`","vU=uvw;vC=cien*vec4(position+normal*.08,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);if(aux.x>8.5)gl_Position=vec4(2.,2.,2.,1.);}`,VD=`in vec3 kol;in vec4 aux;out vec3 vK;void main(){vK=kol*aux.w;gl_Position=aux.x>8.5?projectionMatrix*viewMatrix*vec4(position,1.):vec4(2.,2.,2.,1.);}`,FD=`precision highp float;in vec3 vK;uniform float noc,maska;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;void main(){if(maska>.5||noc<.5)discard;o0=vec4(vK,0.);o1=vec4(0.);o2=vec4(vK*.12,0.);}`")
R("const x=new T.Mesh(g,m);x.frustumCulled=false;return x;};\nconst IDS","const x=new T.Mesh(g,m);x.frustumCulled=false;const d=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VD,fragmentShader:FD,uniforms:{noc:m.uniforms.noc,maska:m.uniforms.maska},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor}));d.frustumCulled=false;d.renderOrder=6;x.add(d);x.dodaj=d;return x;};\nconst IDS")
# mapa cienia bez poświaty
R("const w=M.wie.visible;M.wie.visible=false;","const w=M.wie.visible;M.wie.visible=false;Object.values(M).forEach(x=>x.dodaj&&(x.dodaj.visible=false));")
R("sc.overrideMaterial=null;M.wie.visible=w;","sc.overrideMaterial=null;Object.values(M).forEach(x=>x.dodaj&&(x.dodaj.visible=true));M.wie.visible=w;")
# karp z P4: 0,9 m dalej od prawego łuku
R("return [7.6+u,2.35","return [6.7+u,2.35");R("[[12.5,2.3,-.75],[14.1,2.3+s*1.15,-.7],[13.5,2.3,-.75]]","[[11.6,2.3,-.75],[13.2,2.3+s*1.15,-.7],[12.6,2.3,-.75]]");R("[[9.4,3.3,-.75],[11.4,3.1,-.75],[10.9,4,-.75],[9.9,4.1,-.75]]","[[8.5,3.3,-.75],[10.5,3.1,-.75],[10,4,-.75],[9,4.1,-.75]]");R("for(const u of [9.2,11.8])","for(const u of [8.3,10.9])")
Z()
# ── zestaw ──
s,R,Z=plik('zestaw.mjs')
R("v,col,h=.95,krok=1.35)=>","v,col,h=.95,krok=1.8,ton=null)=>")
R("S.belka([a[0],v+y,a[1]],[b[0],v+y,b[1]],.05,y===h?.07:.04,col);","S.belka([a[0],v+y,a[1]],[b[0],v+y,b[1]],.05,y===h?.07:.04,y===h&&ton?ton:col,y===h&&ton?{k:7,g:1}:{});")
# Arkada: szyba z gradientem, szprosy, gzyms; łuk wyższy
R("{sw=()=>0,kol=hex('#ffb35c'),boki='lr',gzyms=true}","{sw=()=>null,boki='lr',gzyms=true}")
R("if(sw(i))S.cz('łuk okna').q([u0+k*i+.25,v+.5,w1+.03],[u0+k*(i+1)-.25,v+.5,w1+.03],[u0+k*(i+1)-.25,v+h-.7,w1+.03],[u0+k*i+.25,v+h-.7,w1+.03],kol,{k:1})","if(sw(i))S.cz('łuk okna').q([u0+k*i+.25,v+.5,w1+.03],[u0+k*(i+1)-.25,v+.5,w1+.03],[u0+k*(i+1)-.25,v+h-.7,w1+.03],[u0+k*i+.25,v+h-.7,w1+.03],sw(i)[0],{k:1,g:sw(i)[1]})")
R("const a=u0+k*i+.2,b=u0+k*(i+1)-.2,y0=v+.35,y1=v+h-.5,","const a=u0+k*i+.14,b=u0+k*(i+1)-.14,y0=v+.12,y1=v+h-.36,")
R("s?kol:[.03,.035,.055],s?{k:1,g:s,s:.7}:{k:4});","s?wnetrze(s[0],y0,y1,s[2]??.45):odbicie(a,b,y0,y1),s?{k:1,g:s[1]}:{k:4});")
R("export const CIEN=C;","""export const CIEN=C;
const ogr=(x)=>Math.max(0,Math.min(1,x));
/** Światło wnętrza na szybie: jasno u góry przy lampie, ciemniej i bardziej rudo przy podłodze. Barwa na wierzchołek, 0 trójkątów. */
export const wnetrze=(c,v0,v1,dol=.45)=>(p)=>{const t=ogr((p[1]-v0)/(v1-v0));return mix(mul(mix(c,hex('#a8401c'),.3),dol),c,t);};
/** Ciemna szyba: ku górnemu rogowi odbija niebo. */
export const odbicie=(u0,u1,v0,v1)=>(p)=>mix([.028,.032,.05],[.15,.16,.235],ogr((p[1]-v0)/(v1-v0))*ogr((p[0]-u0)/(u1-u0+1e-6)));""")
# Oranżeria: barwy z tabeli, brudne kwatery, gradient
R("{pal,bar=[],pb=0,p=.5,g=.62,pol=.8,m=null}={}","{pal,uklad=null,g=1,pol=.8,m=null}={}")
i=s[0].index("for(let j=0;j<q;j++){const x0=u0+(u1-u0)*j/q+.05");k=s[0].index("\n",i)
s[0]=s[0][:i]+"""for(let j=0;j<q;j++){const x0=u0+(u1-u0)*j/q+.04,x1=u0+(u1-u0)*(j+1)/q-.04,[c,e2]=uklad?uklad(i,j,q):[pal[Math.floor(r(i,j)*pal.length)],.7+.3*r(j,i+7)],P=(x,t)=>[x,v+a[1]+dy*t+ny,a[0]+dw*t+nw];S.q(P(x0,e),P(x1,e),P(x1,1-e),P(x0,1-e),i===0?wnetrze(c,v+a[1],v+b[1],.55):c,{k:1,g:g*e2*(i>2?.8:1),licz:0});}}"""+s[0][k:]
R("S.wach(z<0?l:l.reverse(),p>.8?pal[2]:[.07,.075,.11],p>.8?{k:1,g:.55}:{k:4});}","S.wach(z<0?l:l.reverse(),wnetrze(pal[2],v,v+sc+R,.4),{k:1,g:.6});}")
# maszt: zimny pasek od ulicy
R("S.box(u-.07,u+.07,v,v+h,w-.07,w+.07,C,'fblr');if(S.L>1){","S.box(u-.07,u+.07,v,v+h,w-.07,w+.07,C,'blr');S.q([u-.07,v,w+.07],[u+.07,v,w+.07],[u+.07,v+h,w+.07],[u-.07,v+h,w+.07],hex('#7d93c4'),{k:7,g:.2});if(S.L>1){")
Z()
