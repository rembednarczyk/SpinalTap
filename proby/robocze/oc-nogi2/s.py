import sys
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
def sheet(out,d,s,fr,crop,cols,cw):
    ims=[]
    for k in fr:
        im=Image.open(f'{P}/{d}/{s}-{k:04d}.png').convert('RGB');w,h=im.size
        im=im.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h)))
        im=im.resize((cw,int(im.height*cw/im.width)));ImageDraw.Draw(im).text((4,2),f'{d[3:]} {k}',fill='yellow');ims.append(im)
    ch=ims[0].height;r=-(-len(ims)//cols)
    R=Image.new('RGB',(cols*(cw+3),r*(ch+3)))
    for i,im in enumerate(ims):R.paste(im,(i%cols*(cw+3),i//cols*(ch+3)))
    R.save(out);print(out,R.size)
A=(0.05,.1,.95,.97);F=(.02,.12,.98,.95)
print(Image.open(f'{P}/kl-po/stop-bok-0084.png').size,Image.open(f'{P}/kl-po/palka-seki-bok-0080.png').size)
sheet('stop-bok.png','kl-po','stop-bok',range(82,112),A,10,190)
sheet('stop-przod.png','kl-po','stop-przod',range(82,112),A,10,190)
sheet('bs.png','kl-po','chod-bok',range(176,206),A,10,190)
sheet('sb.png','kl-po','chod-bok',range(246,286),A,10,190)
for n in('cios-bok',):sheet(n+'.png','kl-po',n,range(34,81),F,8,245)
sheet('palka-seki.png','kl-po','palka-seki-bok',range(46,86),F,8,245)
sheet('palka-bieg.png','kl-po','palka-bieg-bok',range(68,108),F,8,245)
sheet('cios-bieg.png','kl-po','cios-bieg-bok',range(68,104),F,8,245)
sheet('hebi.png','kl-po','cios-przod',range(138,201,2),F,8,245)
sheet('oslona.png','kl-po','oslona-bok',range(83,113),(.45,.2,1,.95),8,245)
sheet('ranny.png','kl-po','oslona-ranny-bok',range(345,385),(.0,.12,1,.97),8,245)
