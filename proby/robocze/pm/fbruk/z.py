import sys
from PIL import Image
k=sys.argv[1]
c=Image.new('RGB',(1600,1330))
def p(f,B,wh,at): c.paste(Image.open(f'{k}/{f}.png').convert('RGB').crop(B).resize(wh,Image.LANCZOS),at)
p('mega',(420,380,920,620),(800,384),(0,0)); p('w-mega',(500,300,1000,640),(800,544),(800,0))
p('ulica-wsch',(0,360,1280,720),(800,225),(0,384)); p('w-pas',(0,0,1280,720),(800,450),(0,610)); p('koi',(0,360,1280,720),(800,225),(800,545)); p('prog',(0,540,1280,720),(1600,225),(0,1080))
if len(sys.argv)>3: p(sys.argv[3],(0,360,1280,720),(800,225),(800,800))
c.save(sys.argv[2])
