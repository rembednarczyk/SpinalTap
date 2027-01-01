from PIL import Image
d='/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/shots/'
import os
for n in ['po/sekiA','po/ludzie','p4/reka','po/ruch']:
    im=Image.open(d+n+'.png'); print(n,im.size, os.path.getmtime(d+n+'.png'))
a=Image.open(d+'po/sekiA.png').convert('RGB').crop((0,40,1421,400))
b=Image.open(d+'po/ludzie.png').convert('RGB'); b=b.crop((0,0,b.width,400)); b=b.resize((1421,int(400*1421/b.width)))
c=Image.open(d+'p4/reka.png').convert('RGB'); c=c.resize((1421,int(c.height*1421/c.width)))
o=Image.new('RGB',(1421,a.height+b.height+c.height)); y=0
for i in (a,b,c): o.paste(i,(0,y)); y+=i.height
o.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c1.png')
