# podgląd superSkin poza grą: pod.py wyjście [x=szer m, h, ziarna]; liczby jak w super-skin.ts
import sys,re,numpy as np
from PIL import Image
src=open('/home/user/SpinalTap/.claude/worktrees/malunek-nadbudow/packages/engine/src/npr/super-skin.ts').read()
g=lambda k:[float(x) for x in re.search(r'\b'+k+r': \[?([-\d., ]+)',src).group(1).strip(' ,').split(',')]
T=np.fromfile(sys.argv[0].replace('pod.py','wear512.bin'),np.uint8).reshape(512,512,4)/255.
def tex(u,v,c):
    x=u*512-.5;y=v*512-.5;i=np.floor(x).astype(int);j=np.floor(y).astype(int);a=x-i;b=y-j;t=T[:,:,c]
    return (t[j%512,i%512]*(1-a)+t[j%512,(i+1)%512]*a)*(1-b)+(t[(j+1)%512,i%512]*(1-a)+t[(j+1)%512,(i+1)%512]*a)*b
fr=lambda x:x-np.floor(x)
hsh=lambda a,b:fr(np.sin(a*127.1+b*311.7)*43758.5453)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
hexc=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
S=dict(size=g('size'),weight=g('weight')[0],patch=g('patch')[0],pw=g('patchWeight')[0],fr=g('from: 0.6\\d|streak.*?from')[0] if 0 else float(re.search(r'patchWeight.*?from: ([\d.]+)',src).group(1)),old=float(re.search(r'from: [\d.]+, old: ([\d.]+)',src).group(1)),seam=g('seam')[0],top=float(re.search(r'seam: [\d.]+, top: ([\d.]+)',src).group(1)),low=g('low')[0],run=g('run'))
def wall(W,H,house,paint,ppm=90,rows0=9):
    n=max(1,round(W/1.15));m=max(1,round(H/1.7));X,Y=np.meshgrid((np.arange(int(W*ppm))+.5)/ppm/W*n*1.15,(rows0+m)*1.7-(np.arange(int(H*ppm))+.5)/ppm/H*m*1.7)
    ax=X/1.15;ay=Y/1.7;row=np.floor(ay);ax=ax+.5*np.mod(row,2);cx=np.floor(ax)
    ix=fr(ax)*1.15;iy=fr(ay)*1.7;ox=np.minimum(ix,1.15-ix);oy=np.minimum(iy,1.7-iy);hx=cx+house*3;hy=row+house
    r=hsh(hx+3,hy+3);t=g('tones');s=g('shares');tone=np.where(r<s[0],t[0],np.where(r<s[1],t[1],t[2]))
    skin=np.broadcast_to(paint,X.shape+(3,)).copy();o=hsh(hx+17,hy+17)/g('other')[0]
    C=[hexc(c) for c in re.search(r'colors: \[(.*?)\]',src).group(1).replace('"','').split(', ')]
    for k in range(3):
        a,b=C[k],C[(k+1)%3];q=(o<1)&(np.floor(o*3)==k);skin[q]=a if np.linalg.norm(a-paint)>.12 else b
    skin*=tone[...,None]
    down=1.7-iy;eave=row>=rows0+m-1.5;ran=hsh(hx+29,hy+29);run=S['run'][0]+(S['run'][1]-S['run'][0])*ran;px=X+house*.37+ran*7;py=Y+house*.61+ran*13
    sm=S['weight']*tex(px/S['size'][0],py/S['size'][1],1)+S['pw']*tex(px/S['patch'],py/S['patch'],0)+S['low']+(np.where(eave,S['top'],S['seam'])-g('kept')[0]*(1-ran)-S['low'])*(1-ss(0,1,down/run))
    ru=hexc(re.search(r'rust: "(.*?)"',src).group(1));gr=ru@[.3,.59,.11];ru=gr+(ru-gr)*g('calm')[0]
    old=float(re.search(r'\n  old: ([\d.]+)',src).group(1));R=sm>S['fr'];skin[R]=(ru*np.where(sm>S['old'],old,1)[...,None])[R]
    k=1-.6*(np.minimum(ox,oy)<.014)+.35*((iy>.014)&(iy<.042))+.4*(np.hypot(ox-.075,(fr(iy/.283)-.5)*.283)<.017)
    return np.clip(skin*k[...,None],0,1),R.mean()
P=[('#3c4668',12),('#6a3a4c',5),('#36585c',60)];ims=[]
for h,s in P:
    im,r=wall(10,5.1,s,hexc(h)*1.0);ims.append(im);print(h,'rdza',round(r*100,1),'%')
Image.fromarray((np.concatenate(ims,0)*255).astype(np.uint8)).save(sys.argv[1])
