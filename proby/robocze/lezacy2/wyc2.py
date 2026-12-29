from PIL import Image
import sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
sh=Image.new('RGB',(1500,500))
fs=[('stopy/film-po2',10,401,789),('lezacy2/film-po2',10,401,789),('lezacy2/film-po2',11,385,789)]
for i,(f,c,x,y) in enumerate(fs):
    im=Image.open(S+f+'/powalony.png').convert('RGB'); W=im.width/13; X=int(c*W+x)
    sh.paste(im.crop((X-35,y-35,X+35,y+35)).resize((498,498),Image.NEAREST),(i*500,0))
sh.save(S+'lezacy2/w2.png')
