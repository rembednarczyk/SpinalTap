import json,sys
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'
N=list(json.load(open(P+'film.json')))
print(N)
def fr(n,i,side): 
    im=Image.open(f'f/{N.index(n)*88+i+1:05d}.jpg'); return im.crop((640*side,0,640*side+640,720))
def strip(n,idx,out,side=1,box=(60,110,600,560),cols=5,w=320):
    h=int(w*(box[3]-box[1])/(box[2]-box[0])); rows=-(-len(idx)//cols)
    A=Image.new('RGB',(cols*w,rows*h)); d=ImageDraw.Draw(A)
    for k,i in enumerate(idx):
        A.paste(fr(n,i,side).crop(box).resize((w,h),3),((k%cols)*w,k//cols*h)); d.text(((k%cols)*w+4,k//cols*h+4),f'{n} {i}',fill=(255,255,0))
    A.save(out,quality=88)
if __name__=='__main__':
    D=[8,10,12,14,16,17,18,19,20,21,22,23,24,26,28]; S=[60,62,64,66,68,70,71,72,73,74,75,76,78,80,84]
    for n in N:
        b=(0,0,640,720) if n.startswith('oczy') else (40,110,620,600)
        strip(n,D if n!='zmiana-karabin' else list(range(10,46,2)),f'd-{n}.jpg',box=b); strip(n,S,f's-{n}.jpg',box=b)
