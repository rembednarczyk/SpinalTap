"""Wycina z obrazu okna z ramami i zapisuje obraz gry (1024 x 1024), wersję na telefon (512 x 512, linie światła wmalowane) i te linie jako dane TS."""
import json, math, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation
R='../../../packages'; q=json.load(open('g/maluj.json')); l=json.load(open('g/linie.json')); X,Y,WD,HG=q['x0'],q['y0'],q['w'],q['h']; PLATY,SOCZ=l['platy'],l['socz']
p=Image.open('g/mural-tex-pelny.png'); W,H=p.size; s=W/WD; px=lambda P:[((v[0]-X)/WD*W,(Y+HG-v[1])/HG*H) for v in P]
m=Image.new('L',p.size,0); d=ImageDraw.Draw(m)
for a,b,c,e in PLATY: d.rectangle([*px([(a,e)])[0],*px([(b,c)])[0]],fill=255)
al=np.minimum(np.asarray(p)[...,3],np.asarray(m)); p.putalpha(Image.fromarray(al))
def linia(d,P,barwa,razy=1.,plus=0.):
    """Linia o szerokości z punktów (m), razy i plus, z okrągłymi złączami; od zera, gdy punkt ją ma od zera."""
    r=[(v[2]*razy+plus*min(1,v[2]/.02))*s/2 for v in P]; Q=px(P)
    for i,(u,v) in enumerate(zip(Q,Q[1:])):
        n=max(2,int(math.hypot(v[0]-u[0],v[1]-u[1])/2))
        for k in range(n+1): t=k/n; x,y,h=u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,r[i]+(r[i+1]-r[i])*t; d.ellipse([x-h,y-h,x+h,y+h],fill=barwa)
# poświata wokół linii światła, wmalowana farbą pod nie, żeby kontur było widać z 40 m; tylko na tle, nie na postaci ani na ściegach
M=np.load('g/maski.npz'); a=np.asarray(p).astype(float).copy()
for ln,plus,moc,c,b in((l['ramie'],.065,215,(70,205,165),M['proteza']|M['szwy']),(l['wlosy'],.045,200,(178,165,215),M['glowa'])):
    h=Image.new('L',p.size,0); d=ImageDraw.Draw(h)
    for P in ln: linia(d,P,moc,plus=plus)
    t=(np.asarray(h)*~binary_dilation(b,iterations=3))[...,None]/255.; a[...,:3]=a[...,:3]*(1-t)+np.array(c)*t
p=Image.fromarray(a.astype(np.uint8))
p.resize((1024,1024),Image.LANCZOS).save(f'{R}/app/public/textures/mural-bronka.png',optimize=True)
# telefon: farba przyciemniona do 0,82, światło jaśniejsze od każdej farby, te same linie
a=np.asarray(p).copy(); a[...,:3]=np.minimum(a[...,:3]*.82,209); n=Image.fromarray(a); d=ImageDraw.Draw(n)
hexa=lambda h:tuple(int(int(h[i:i+2],16)*255/max(int(h[j:j+2],16) for j in(0,2,4))) for i in(0,2,4))+(255,)
for k,barwa,razy in(('ramie','57f0c0',1),('wlosy','d9c8ff',1),('igla','eafff8',.9),('nic','ff3d6e',1.17)):
    for P in l[k]: linia(d,P,hexa(barwa),razy)
x,y,r0,r1=SOCZ; d.ellipse([*px([(x-r1,y+r1)])[0],*px([(x+r1,y-r1)])[0]],outline=hexa('7dffe0'),width=round((r1-r0)*s))
b=np.asarray(n).copy(); b[...,3]=al; Image.fromarray(b).resize((512,512),Image.LANCZOS).save(f'{R}/app/public/textures/mural-bronka-low.png',optimize=True)
f=lambda L:'[\n'+''.join('  ['+', '.join(f'[{x:.2f}, {y:.2f}, {w:.3f}]' if k!='wlosy' else f'[{x:.3f}, {y:.3f}, {w:.3f}]' for x,y,w in P)+'],\n' for P in L)+']'
def dane(nazwa,co,klucz):
    global k; k=klucz; return f'/** {co} */\nexport const {nazwa}: readonly MuralLine[] = {f(l[klucz])};\n'
open(f'{R}/engine/src/renderer/mapcity/facade2077/mural-lines.generated.ts','w').write(f"""/** Written by `tools/blender/patronka/zrob.sh`: the patron saint's picture on the clinic (ADR-0143 P4), in world metres (x, y). */
export const MURAL_PICTURE = {{ x: {X:.3f}, y: {Y:.3f}, wide: {WD}, high: {HG} }} as const;
/** The wall between the windows' frames the picture is on (x from and to, y from and to). */
export const MURAL_PATCHES: readonly (readonly [number, number, number, number])[] = {json.dumps(PLATY)};
/** A line of light: its points with its width at each (m). */
export type MuralLine = readonly (readonly [x: number, y: number, wide: number])[];
"""+dane('MURAL_ARM',"The arm's outline, widest at the shoulder and the elbow; none by the needle nor between the fingers.",'ramie')+dane('MURAL_HAIR',"The hair's, from nothing by her temple to the lens.",'wlosy')+dane('MURAL_NEEDLE',"The needle, from its eye to its point by the crack's head.",'igla')+dane('MURAL_THREAD','The thread where the hand does not hide it, then the stitches over the crack.','nic')+f"""/** The lit ring of her lens: its middle, its radii. */
export const MURAL_LENS = {{ x: {SOCZ[0]}, y: {SOCZ[1]}, r: [{SOCZ[2]}, {SOCZ[3]}] }} as const;
""")
