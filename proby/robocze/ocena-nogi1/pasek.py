import sys
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
def row(d,s,v,frames,crop=None):
    ims=[]
    for k in frames:
        im=Image.open(f'{P}/{d}/{s}-{v}-{k:04d}.png').convert('RGB')
        if crop: w,h=im.size; im=im.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h)))
        ims.append(im)
    w=sum(i.width+3 for i in ims); R=Image.new('RGB',(w,ims[0].height+20),(20,20,20)); x=0; g=ImageDraw.Draw(R)
    for k,i in zip(frames,ims): R.paste(i,(x,20)); g.text((x+4,4),f'{d[3:]} {s} {k/60:.3f}s',fill='white'); x+=i.width+3
    return R
def stack(rows,out,maxw=2400):
    W=max(r.width for r in rows); H=sum(r.height for r in rows); I=Image.new('RGB',(W,H),(20,20,20)); y=0
    for r in rows: I.paste(r,(0,y)); y+=r.height
    if W>maxw: I=I.resize((maxw,int(H*maxw/W)))
    I.save(out); print(I.size)
if __name__=='__main__':
    s,v,a,b,c=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
    cr=[float(q) for q in sys.argv[7].split(',')] if len(sys.argv)>7 else None
    stack([row('kl-przed',s,v,range(a,b,c),cr),row('kl-po',s,v,range(a,b,c),cr)],sys.argv[6])
