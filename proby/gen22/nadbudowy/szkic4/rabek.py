"""Czy ciemna bryła odcina się od nieba: jasność nieba, ściany i najjaśniejszego piksela w pasie 4 px od krawędzi."""
from pomiar import *
from PIL import ImageFilter
def f(n,plik,maska,nr):
    a=np.asarray(Image.open(plik).convert('L').resize((1280,720),Image.BOX)).astype(float);q=np.asarray(Image.open(maska).convert('RGB'))[::2,::2]
    m=np.round(q[...,0]/25.5)==nr;s=q[...,1]>128
    r=lambda b,k:np.asarray(Image.fromarray((b*255).astype('uint8')).filter(ImageFilter.MaxFilter(k)))>0
    kr=[(y,x) for y,x in zip(*np.nonzero(m&r(s,3)))]
    o=[a[max(0,y-3):y+4,max(0,x-3):x+4][m[max(0,y-3):y+4,max(0,x-3):x+4]].max() for y,x in kr];nb=np.median(a[r(m,9)&s])
    o=np.array(o);print(f"{n:26s} niebo {nb:.0f}, bryła {np.median(a[m]):.0f}, krawędź jaśniejsza od nieba o ≥12: {100*np.mean(o>=nb+12):.0f}% obwodu, mediana krawędzi {np.median(o):.0f}")
for k,nr,n in(('gE',1,'Nawis'),('gD',8,'Wodociąg'),('gA',5,'Jarzmo')):
    f(n+', przedtem',f'../kadry2/n-{k}.png',f'../kadry3/mA-{k}.png',nr)
    for w in'AB':f(f'{n}, {w}',f'../kadry3/{w}-{k}.png',f'../kadry3/m{w}-{k}.png',nr)
    if k!='gA':f(f'{n}, B, niebo jak w grze',f'../kadry3/Bc-{k}.png',f'../kadry3/mB-{k}.png',nr)
