import sys
from PIL import Image,ImageDraw
R='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
def mont(out,items,box,scale,cols):
    ims=[]
    for b,s,k in items:
        i=Image.open(f'{R}{b}/{s}/{k:04d}.jpg'); 
        W,H=i.size
        c=i.crop([int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H)]); c=c.resize((int(c.width*scale),int(c.height*scale)),Image.LANCZOS)
        ImageDraw.Draw(c).text((4,4),f'{b[-2:]} {s} {k} {W}x{H}',fill='red'); ims.append(c)
    w,h=ims[0].size; n=len(ims)
    m=Image.new('RGB',(cols*(w+3),-(-n//cols)*(h+3)))
    for j,c in enumerate(ims): m.paste(c,((j%cols)*(w+3),(j//cols)*(h+3)))
    m.save(out); print(m.size)
if __name__=='__main__':
    out=sys.argv[1]; box=[float(x) for x in sys.argv[2].split(',')]; sc=float(sys.argv[3]); cols=int(sys.argv[4])
    mont(out,[(a.split(':')[0],a.split(':')[1],int(a.split(':')[2])) for a in sys.argv[5:]],box,sc,cols)
