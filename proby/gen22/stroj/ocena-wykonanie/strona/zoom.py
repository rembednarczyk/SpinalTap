from PIL import Image
def L(m,s): return Image.open(f"{m}/{s}.png").convert("RGB")
def cell(m,s,i,w=400,h=600,cols=None):
    im=L(m,s);c=im.width//w;return im.crop(((i%c)*w,(i//c)*h,(i%c)*w+w,(i//c)*h+h))
def row(items,name,W=560):
    R=[]
    for im,b in items:
        x=im.crop(b);R.append(x.resize((W,int(W*x.height/x.width)),0))
    n=4;H=max(r.height for r in R);k=-(-len(R)//n);o=Image.new("RGB",(n*(W+6),k*(H+6)))
    for i,r in enumerate(R): o.paste(r,((i%n)*(W+6),(i//n)*(H+6)))
    o.save(name);print(name,o.size)
row([(cell('C','kuc',3),(250,450,400,600)),(cell('C','bieg',9),(170,430,320,580)),(cell('B','kuc',3),(250,450,400,600)),(cell('B','bieg',9),(170,420,320,570)),(cell('A','kuc',3),(250,450,400,600)),(cell('A','bieg',8),(170,400,320,550)),(cell('C','kuc',4),(0,350,200,550)),(cell('B','bieg',8),(170,400,320,550))],'z_buty.png')
row([(cell('A','wszczepy',3),(200,150,400,350)),(cell('B','wszczepy',3),(200,150,400,350)),(cell('C','wszczepy',3),(200,150,400,350)),(cell('A','wszczepy',2),(0,150,200,350)),(cell('A','hebi',0),(50,50,330,330)),(cell('B','hebi',0),(50,50,330,330)),(cell('C','hebi',0),(50,50,330,330)),(cell('C','hebi',1),(80,150,360,430))],'z_wszcz_hebi.png')
row([(cell(m,'kamiz',i),b) for i,b in((1,(80,100,360,380)),(4,(80,60,360,340))) for m in 'ABC']+[(cell('C','zblizenia',2,500,600),(150,350,350,550)),(cell('A','zblizenia',0,500,600),(120,100,370,350))],'z_kamiz.png')
row([(cell(m,'fppx',i,960,540),b) for m in 'ABC' for i,b in((2,(420,300,840,540)),(4,(520,300,960,540)))]+[(cell('A','fppx',5,960,540),(0,300,440,540)),(cell('C','fppx',1,960,540),(500,300,940,540))],'z_fpp.png')
row([(cell(m,'bron',i),b) for i,b in((3,(100,200,350,450)),(5,(80,150,360,430))) for m in 'ABC']+[(cell('A','bron',0),(80,150,360,430)),(cell('C','kuc',5),(80,100,360,380))],'z_bron.png')
