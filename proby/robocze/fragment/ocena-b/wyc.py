from PIL import Image
B='/tmp/claude-0/s/999399459739/scratchpad/'
G=B+'fragment/zdj1/po/';V=B+'wizja/shots/pelna-moc-';O=B+'fragment/ocena-b/'
def row(items,out,h=520):
    ims=[]
    for p,box in items:
        i=Image.open(p+'.png').convert('RGB').crop(box); ims.append(i.resize((round(i.width*h/i.height),h),Image.LANCZOS))
    w=sum(i.width+8 for i in ims); c=Image.new('RGB',(w,h),(255,255,255));x=0
    for i in ims: c.paste(i,(x,0));x+=i.width+8
    if w>1600: c=c.resize((1600,h*1600//w),Image.LANCZOS)
    c.save(O+out)
row([(V+'zdobienia',(560,420,960,690)),(G+'zdobienia',(550,440,980,680)),],'w1-portal.png')
row([(V+'zdobienia',(560,140,960,440)),(G+'zdobienia',(560,150,980,480)),],'w2-okna.png')
row([(V+'prog',(350,360,780,620)),(G+'prog',(350,340,820,620)),],'w3-koi.png')
row([(V+'prog',(60,480,700,720)),(G+'prog',(60,520,700,720)),],'w4-bruk.png',420)
row([(V+'zdobienia',(280,540,1000,720)),(G+'zdobienia',(280,540,1000,720)),],'w5-bruk2.png',300)
row([(V+'mega',(300,360,900,720)),(G+'mega',(300,340,900,720)),],'w6-mega.png')
row([(G+'klinika',(140,430,300,620)),(G+'zdobienia',(400,530,560,680)),(G+'ulica-wsch',(0,340,240,620)),(G+'mega',(440,440,600,680))],'w7-bledy.png')
row([(G+'portal',(120,0,260,300)),(G+'portal',(380,200,920,480)),],'w8-portal2.png')
row([(V+'prog',(340,40,900,300)),(G+'prog',(340,0,900,300)),],'w9-dach.png')
row([(G+'koi',(130,20,360,370)),(G+'koi',(560,330,1080,600)),(G+'koi',(720,600,900,720))],'w10-koi2.png')
row([(V+'mega',(880,180,1280,680)),(G+'mega',(880,0,1280,690)),],'w11-setka.png',900)
row([(V+'zdobienia',(960,60,1280,680)),(G+'zdobienia',(960,60,1280,680)),],'w12-siec.png',900)
