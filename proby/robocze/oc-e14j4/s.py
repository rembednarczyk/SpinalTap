import subprocess,sys
from PIL import Image,ImageDraw
F='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/film4.mp4'
def frames(s,ks):
    sel='+'.join(f'eq(n\\,{440*s+88+4*k+1})' for k in ks)
    st=440*s/60
    sel='+'.join(f'eq(n\\,{88+4*k+1})' for k in ks)
    b=subprocess.run(['ffmpeg','-v','error','-ss',f'{st:.4f}','-i',F,'-vf',f"select='{sel}'",'-vsync','0','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    n=1920*720*3
    return [Image.frombytes('RGB',(1920,720),b[i*n:(i+1)*n]) for i in range(len(b)//n)]
def sheet(s,ks,cols,box,out,sc=1,vs=(2,)):
    fr=frames(s,ks); x0,y0,x1,y1=box; w,h=int((x1-x0)*sc),int((y1-y0)*sc)
    rows=(len(ks)+cols-1)//cols
    A=Image.new('RGB',(w*cols,(h+2)*rows*len(vs)));d=ImageDraw.Draw(A)
    for i,(k,f) in enumerate(zip(ks,fr)):
        for j,v in enumerate(vs):
            r=(i//cols)*len(vs)+j; p=(i%cols*w,r*(h+2))
            A.paste(f.crop((640*v+x0,y0,640*v+x1,y1)).resize((w,h),3),p); d.text((p[0]+4,p[1]+4),f'v{v} k{k} {(k-6)/60:.3f}',fill=(255,255,0))
    A.save(out);print(out,A.size,len(fr))
