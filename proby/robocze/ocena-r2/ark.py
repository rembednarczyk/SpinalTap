import sys
from PIL import Image,ImageDraw
O='/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/'
def ark(kat,ujecie,kl,out,crop,kol,w,rows=('dzis','nowe')):
    x0,y0,x1,y1=crop; h=int(w*(y1-y0)/(x1-x0)); n=len(kl); blok=(n+kol-1)//kol
    A=Image.new('RGB',(kol*w,blok*len(rows)*h)); d=ImageDraw.Draw(A)
    for j,i in enumerate(kl):
        for r,k in enumerate(rows):
            im=Image.open(f'{O}{kat}/{ujecie}-{k}/{i:04d}.jpg').crop(crop).resize((w,h),Image.LANCZOS)
            p=((j%kol)*w,((j//kol)*len(rows)+r)*h); A.paste(im,p); d.text((p[0]+4,p[1]+4),f'{k} {i}',fill='yellow')
    A.save(out,quality=90); print(out,A.size)
if __name__=='__main__':
    ark('klatki2','26',list(range(0,78,5)),'ume_wst.jpg',(0,0,640,720),8,200)
    ark('klatki2','07',list(range(0,33,3)),'ume_ch.jpg',(100,0,540,720),11,145)
    ark('klatki2','23',list(range(0,96,8)),'goro.jpg',(0,0,640,720),7,228)
    ark('klatki2','24',list(range(0,78,5)),'mori.jpg',(0,0,640,720),8,200)
    ark('klatki2','25',list(range(0,72,3)),'gang.jpg',(100,0,540,720),13,123)
