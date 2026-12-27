from PIL import Image
Z='/tmp/claude-0/s/999399459739/scratchpad/pm/mokro/zdj/'; W='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
def st(n,l):
    ims=[Image.open(f).convert('RGB').crop(b) for f,b in l]; ims=[i.resize((1280,round(i.height*1280/i.width)),Image.LANCZOS) for i in ims]
    o=Image.new('RGB',(1280,sum(i.height+6 for i in ims))); y=0
    for i in ims:o.paste(i,(0,y)); y+=i.height+6
    o.save(n)
B=(0,570,1280,720)
st('z1.png',[(W+'prog.png',B),(Z+'po/prog-22.png',B),(Z+'po-medium/prog-22.png',B),(Z+'po-low/prog-22.png',B),(W+'mega.png',B),(Z+'po/mega-22.png',B),(Z+'po-low/mega-22.png',B),(W+'zdobienia.png',B),(Z+'po/zdobienia-22.png',B)])
st('z2.png',[(Z+'po/klin-22.png',(200,440,840,720)),(Z+'po/klin-22.png',(700,350,1280,720)),(Z+'po/koi-22.png',(450,430,1090,720)),(Z+'po/zach-22.png',(380,380,1020,720))])
