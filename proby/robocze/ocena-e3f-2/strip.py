import sys
from PIL import Image,ImageDraw
R='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
def strip(out,seg,w,frs,crop=(0,0,1,1),sw=250):
    rows=[]
    for d in ('klatki-w','klatki2'):
        for f in frs:
            im=Image.open(f'{R}{d}/{seg:02d}-{w}/{f:04d}.jpg').convert('RGB'); a,b=im.size
            im=im.crop((int(crop[0]*a),int(crop[1]*b),int(crop[2]*a),int(crop[3]*b)))
            im=im.resize((sw,int(im.size[1]*sw/im.size[0]))); ImageDraw.Draw(im).text((4,4),f'{seg}-{w} kl{f}',fill=(255,0,0)); rows.append(im)
    n=len(frs); h=rows[0].size[1]; o=Image.new('RGB',(sw*n,h*2))
    for i,im in enumerate(rows): o.paste(im,(sw*(i%n),h*(i//n)))
    o.save(out)
if __name__=='__main__':
    strip(*eval(sys.argv[1]))
