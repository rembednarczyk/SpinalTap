from PIL import Image
F='/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy'
a=[Image.open(f'{F}/{k}/koi-22.png').convert('RGB') for k in('k048','k041')]
print(a[0].size)
w,h=a[0].size
o=Image.new('RGB',(1600,1000))
for i,im in enumerate(a): o.paste(im.resize((800,450)),(i*800,0))
b=(int(w*.2),int(h*.35),int(w*.8),int(h*.6))
for i,im in enumerate(a): o.paste(im.crop(b).resize((1600,275*1)) if 0 else im.crop(b).resize((1056,248)),(0,460+i*255))
o.save(F+'/kr.png')
