from PIL import Image
o='../ocena_seki/'
a=Image.open('arkusz_rozmowa.png').convert('RGB')
im=Image.new('RGB',(2000,1000))
# lewe polowy wierszy 0..3
for i in range(4):
    y=i*624
    c=a.crop((600,y+330,900,y+580)) ; im.paste(c.resize((1000,833)).crop((0,0,1000,500)) if 0 else c.resize((600,500)),((i%2)*1000,(i//2)*500))
im.save(o+'roz.png')
a.crop((0,1248,1000,1848)).resize((1600,960)).save(o+'roz2.png')
m=Image.open('arkusz_miny.png').convert('RGB')
im=Image.new('RGB',(1920,960))
for k,(r,c) in enumerate([(2,0),(2,1),(3,0),(3,1)]):
    x=c*480;y=r*504
    im.paste(m.crop((x+60,y+130,x+400,y+470)).resize((960,960)).resize((480,480)),(k*480,0))
    im.paste(m.crop((x+100,y+330,x+350,y+455)).resize((960,480)).crop((0,0,960,480)).resize((480,240)),(k*480,480))
im.save(o+'miny.png')
m.crop((60,1130,860,1440)).resize((1600,620),3).save(o+'v2oczy.png')
m.crop((60,1640,860,1940)).resize((1600,600),3).save(o+'v3oczy.png')
g=Image.open('arkusz_glowny.png').convert('RGB')
w=Image.new('RGB',(1800,900))
for k,r in enumerate((2,3)):
    y=r*584; w.paste(g.crop((560+190,y+170,560+430,y+460)).resize((745,900),3),(k*900,0))
w.save(o+'34.png')
w=Image.new('RGB',(1800,900))
for k,r in enumerate((2,3)):
    y=r*584; w.paste(g.crop((1120+300,y+170,1120+540,y+460)).resize((745,900),3),(k*900,0))
w.save(o+'bok.png')
