# arkusz trafien: po | mapa czesci | dzis
import json,sys
from PIL import Image,ImageDraw
T='/tmp/claude-0/s/999399459739/scratchpad/tulow2/m1/'
def kom(k,u,n,x,y,s,r=22,p=4):
    o=Image.new('RGB',(3*2*r*p+8,2*r*p+14))
    for i,f in enumerate((f'po/{k}/{u}/{n:04d}.jpg',f'po/{k}/{u}/{n:04d}.a.png',f'dzis/{k}/{u}/{n:04d}.jpg')):
        im=Image.open(T+f).convert('RGB').crop((x-r,y-r,x+r,y+r)).resize((2*r*p,2*r*p),Image.NEAREST if i==1 else Image.BICUBIC);o.paste(im,(i*(2*r*p+2),14))
    ImageDraw.Draw(o).text((2,1),f'{k} {u} {n} {s}px {x},{y}',fill=(255,255,0));return o
def ark(L,out,kol):
    W,H=L[0].size;o=Image.new('RGB',((W+6)*kol,(H+2)*((len(L)+kol-1)//kol)))
    for i,c in enumerate(L):o.paste(c,(i%kol*(W+6),i//kol*(H+2)))
    o.save(out);print(out,len(L),o.size)
if __name__=='__main__':
    N=json.load(open('nowe.json'));t=sys.argv[1];m=int(sys.argv[2]);L=[]
    for q,h in N.items():
        k,u,z=q.split('/')
        if z!=t: continue
        h=[x for x in h if x[3]>int(sys.argv[3])]
        for s,n,x,y in h[:m]: L.append(kom(k,u,n,x,y,s))
    for i in range(0,len(L),21): ark(L[i:i+21],f't-{t}-{i//21}.png',3)
