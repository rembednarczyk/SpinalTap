import sys,glob
from PIL import Image,ImageDraw
def sheet(out,rows,cols,box,h):
    ims=[]
    w=int((box[2]-box[0])*h/(box[3]-box[1]))
    S=Image.new('RGB',(w*cols,h*len(rows)))
    for r,(d,idx) in enumerate(rows):
        for c,i in enumerate(idx):
            im=Image.open(f'klatki/{d}/{i:04d}.jpg').crop(box).resize((w,h),Image.LANCZOS)
            ImageDraw.Draw(im).text((4,4),f'{d} {i}',fill='yellow')
            S.paste(im,(w*c,h*r))
    S.save(f'{sys.argv[1]}/{out}.jpg',quality=90); print(out,S.size)
b=(60,120,640,720)
i1=[0,4,8,12,16,20]; i2=[24,28,32,36,40,44]; i3=[48,52,56,60,66,72]
sheet('kaito',[('03-dzis',i1),('03-nowe',i1),('03-dzis',i2),('03-nowe',i2),('03-dzis',i3),('03-nowe',i3)],6,(0,0,640,720),300)
i1=[0,5,9,12,15];i2=[18,21,25,30,38]
sheet('roll',[('18-dzis',i1),('18-nowe',i1),('18-dzis',i2),('18-nowe',i2)],5,(0,0,640,720),360)
i=[0,4,8,12,16,20]
sheet('ume',[('07-dzis',i),('07-nowe',i),('09-dzis',[0,4,8,12,16,20]),('09-nowe',[0,4,8,12,16,20])],6,(0,0,640,720),300)
sheet('mori',[('04-dzis',i),('04-nowe',i),('06-dzis',i),('06-nowe',i)],6,(0,0,640,720),300)
