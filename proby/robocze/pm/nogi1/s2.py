import sys
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
def sheet(s,v,fr,crop,out,ds,cw=280):
    rows=[]
    for d in ds:
        ims=[]
        for k in fr:
            a=Image.open(f'{P}/{d}/{s}-{v}-{k:04d}.png').convert('RGB')
            w,h=a.size; a=a.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h))); a=a.resize((cw,int(a.height*cw/a.width)),Image.LANCZOS); ImageDraw.Draw(a).text((3,3),f'{d[3:]} {k}',fill='yellow'); ims.append(a)
        rows.append(ims)
    h=rows[0][0].height; S=Image.new('RGB',(cw*len(fr),h*len(rows)))
    for j,r in enumerate(rows):
        for i,a in enumerate(r): S.paste(a,(i*cw,j*h))
    S.save(out)
