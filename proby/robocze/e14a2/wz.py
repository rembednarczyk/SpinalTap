from PIL import Image,ImageDraw
r=Image.open('/root/wzor-seki/bielizna/d6cb31ac-image.jpg').convert('RGB')
def cut(boxes,k,out):
    ims=[r.crop(b).resize(((b[2]-b[0])*k,(b[3]-b[1])*k),Image.LANCZOS) for b in boxes]
    g=Image.new('RGB',(sum(i.width for i in ims),max(i.height for i in ims)));x=0
    for i,b in zip(ims,boxes):
        d=ImageDraw.Draw(i)
        for y in range(b[1]-b[1]%20+20,b[3],20): d.line([(0,(y-b[1])*k),(8,(y-b[1])*k)],fill=(255,0,0));d.text((10,(y-b[1])*k-5),str(y),fill=(200,0,0))
        for xx in range(b[0]-b[0]%20+20,b[2],20): d.line([(  (xx-b[0])*k,0),((xx-b[0])*k,8)],fill=(255,0,0));d.text(((xx-b[0])*k-8,9),str(xx),fill=(200,0,0))
        g.paste(i,(x,0));x+=i.width
    g.save(out);print(g.size)
cut([(60,120,320,310),(812,120,1072,310)],3,'w-gora.png')
cut([(130,290,245,520),(400,290,515,520),(655,290,740,520),(885,290,1000,520)],4,'w-nogi.png')
cut([(345,120,570,310),(650,120,750,310),(1140,120,1230,310)],4,'w-ukosbok.png')
