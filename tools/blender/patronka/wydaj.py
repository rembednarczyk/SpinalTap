"""Wycina z obrazu okna z ramami i zapisuje obraz gry (1024 x 1024), wersję na telefon (512 x 512, linie światła wmalowane) i te linie jako dane TS."""
import json, math, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation
R='../../../packages'; q=json.load(open('g/maluj.json')); l=json.load(open('g/linie.json')); X,Y,WD,HG=q['x0'],q['y0'],q['w'],q['h']; f=lambda P:'['+', '.join(f'[{x:.2f}, {y:.2f}]' for x,y in P)+']'
PLATY=[(322.52,323.17,8.44,9.3),(322.52,323.17,11.22,11.5),(323.17,324.6,5.5,11.5),(324.6,326.3,8.44,9.3),(324.6,326.3,11.22,11.5),(326.3,326.62,6.6,11.5)]   # x od, do, y od, do: mur między ramami okien
SOCZ=(324.435,10.07,.066,.118)
p=Image.open('g/mural-tex-pelny.png'); W,H=p.size; px=lambda P:[((x-X)/WD*W,(Y+HG-y)/HG*H) for x,y in P]
m=Image.new('L',p.size,0); d=ImageDraw.Draw(m)
for a,b,c,e in PLATY: d.rectangle([*px([(a,e)])[0],*px([(b,c)])[0]],fill=255)
al=np.minimum(np.asarray(p)[...,3],np.asarray(m)); p.putalpha(Image.fromarray(al))
# poświata wokół linii światła, wmalowana farbą pod nie, żeby kontur było widać z 40 m
s=W/WD; A=l['proteza']; IG=lambda x,y:x<323.5 and 7.8<y<8.4   # przy igle bez konturu
OB=[A[k:]+A[:k] for k in [next(i for i,v in enumerate(A) if IG(*v))]][0]; OB=[v for v in OB if not IG(*v)]
h=Image.new('L',p.size,0); d=ImageDraw.Draw(h); d.line(px(OB),fill=215,width=round(.105*s),joint='curve'); a=np.asarray(p).astype(float).copy()
g=Image.new('L',p.size,0); d=ImageDraw.Draw(g); d.line(px(l['wlosy']),fill=200,width=round(.085*s),joint='curve')
M=np.load('g/maski.npz'); za=lambda b:~binary_dilation(b,iterations=3)   # poświata tylko na tle, nie na postaci
for k,c,b in((h,(70,205,165),M['proteza']),(g,(178,165,215),M['glowa'])): t=(np.asarray(k)*za(b))[...,None]/255.; a[...,:3]=a[...,:3]*(1-t)+np.array(c)*t
p=Image.fromarray(a.astype(np.uint8))
p.resize((1024,1024),Image.LANCZOS).save(f'{R}/app/public/textures/mural-bronka.png',optimize=True)
# telefon: farba przyciemniona do 0,82, światło jaśniejsze od każdej farby; układ jak w facade2077/mural.ts
a=np.asarray(p).copy(); a[...,:3]=np.minimum(a[...,:3]*.82,209); n=Image.fromarray(a); d=ImageDraw.Draw(n)
hexa=lambda h:tuple(int(int(h[i:i+2],16)*255/max(int(h[j:j+2],16) for j in(0,2,4))) for i in(0,2,4))+(255,)
lin=lambda P,w,h:d.line(px(P),fill=hexa(h),width=round(w*s),joint='curve')
luk=lambda c,r,o,k,n:[(c[0]+r*math.cos(math.radians(o+(k-o)*i/n)),c[1]+r*math.sin(math.radians(o+(k-o)*i/n))) for i in range(n+1)]
lin(OB,.04,'57f0c0'); lin(l['wlosy'],.032,'d9c8ff')
x,y,r0,r1=SOCZ; d.ellipse([*px([(x-r1,y+r1)])[0],*px([(x+r1,y-r1)])[0]],outline=hexa('7dffe0'),width=round((r1-r0)*s))
c=(l['chwyt'][0]+.344,l['chwyt'][1]-.32); ig=luk(c,.47,112,246,24); lin(ig,.045,'eafff8'); K=l['pekniecie']
lin([ig[0],(c[0]+.1,c[1]+.26),(c[0]+.12,c[1]-.1),(c[0]+.02,c[1]-.4),(K[0][0]+.04,K[0][1])],.028,'ff3d6e')
for u,v in zip(K,K[1:]):
    t=math.hypot(v[0]-u[0],v[1]-u[1]); nx,ny=-(v[1]-u[1])/t*.09,(v[0]-u[0])/t*.09
    for k in(.25,.75): x,y=u[0]+(v[0]-u[0])*k,u[1]+(v[1]-u[1])*k; lin([(x-nx,y-ny-.02),(x+nx,y+ny+.02)],.028,'ff3d6e')
b=np.asarray(n).copy(); b[...,3]=al; Image.fromarray(b).resize((512,512),Image.LANCZOS).save(f'{R}/app/public/textures/mural-bronka-low.png',optimize=True)
open(f'{R}/engine/src/renderer/mapcity/facade2077/mural-lines.generated.ts','w').write(f"""/** Written by `tools/blender/patronka/zrob.sh`: the patron saint's picture on the clinic (ADR-0143 P4), in world metres (x, y). */
export const MURAL_PICTURE = {{ x: {X:.3f}, y: {Y:.3f}, wide: {WD}, high: {HG} }} as const;
/** The wall between the windows' frames the picture is on (x from and to, y from and to). */
export const MURAL_PATCHES: readonly (readonly [number, number, number, number])[] = {json.dumps(PLATY)};
export const MURAL_ARM: readonly (readonly [number, number])[] = {f(l['proteza'])};
export const MURAL_HAIR: readonly (readonly [number, number])[] = {f(l['wlosy'])};
export const MURAL_CRACK: readonly (readonly [number, number])[] = {f(l['pekniecie'])};
/** Where the finger and the thumb hold the needle. */
export const MURAL_GRIP = [{l['chwyt'][0]:.3f}, {l['chwyt'][1]:.3f}] as const;
/** The lit ring of her lens: its middle, its radii. */
export const MURAL_LENS = {{ x: {SOCZ[0]}, y: {SOCZ[1]}, r: [{SOCZ[2]}, {SOCZ[3]}] }} as const;
""")
