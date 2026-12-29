import sys
from PIL import Image
d=sys.argv[1]
o=lambda n:Image.open(d+'/'+n+'-22.png').convert('RGB')
A=Image.new('RGB',(1600,1910))
A.paste(o('portal3').resize((960,540)),(0,0))
A.paste(o('kart').crop((340,40,940,520)).resize((640,512)),(964,0))
A.paste(o('klin-gora').resize((960,540)),(0,544))
A.paste(o('koi').crop((500,330,860,600)).resize((640,480)),(964,544))
A.paste(o('koi').crop((150,120,1110,420)).resize((1600,500)),(0,1088))
p=o('zdobienia-pion'); A.paste(p.crop((130,270,720,440)).resize((1100,317)),(0,1592)); A.paste(o('prog').crop((350,220,820,460)).resize((496,253)),(1104,1592))
A.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/z4.png')
