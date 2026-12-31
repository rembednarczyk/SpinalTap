from PIL import Image
F='/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy'; S='/tmp/claude-0/s/999399459739/scratchpad'
o=Image.new('RGB',(1500,1500))
for i,f in enumerate([S+'/fragment/zdj1/po/ulica-wsch.png',F+'/k048/ulica-wsch-22.png',F+'/k041/ulica-wsch-22.png',S+'/wizja/shots/pelna-moc-mega.png']):
    im=Image.open(f).convert('RGB'); print(f,im.size); w,h=im.size
    c=im.crop((int(.7*w),int(.25*h),w,int(.45*h))) if i<3 else im
    o.paste(c.resize((1400,int(1400*c.size[1]/c.size[0]))) if i<3 else c.resize((700,394)),(0,i*370) if i<3 else (0,1110))
o.save(F+'/kr2.png')
