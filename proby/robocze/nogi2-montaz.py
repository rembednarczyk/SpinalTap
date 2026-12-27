import os,glob,shutil,subprocess
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/'
F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
shutil.rmtree(S+'nogi2-f',ignore_errors=True); os.makedirs(S+'nogi2-f'); n=0; FW,FH=1280,560
for t,s,a,b,crop in (('Zatrzymanie w pół zamachu pałką','n2-zamach',92,103,(0,0,1,1)),('Cios Seki w klatce zatrzymania','n2-cios-stop',89,100,(0,0,1,1)),('Ranny wchodzi za niską osłonę','n2-ranny',158,169,(0,0,1,1)),('Słabsze trafienie w zachwianiu','n2-slabsze',122,133,(.5,.1,1,1)),('Zatrzymanie z biegu, biodra','stop',83,94,(0,0,1,1))):
    fr=[]
    for k in range(a,b+1):
        C=Image.new('RGB',(FW,FH),(20,20,20)); g=ImageDraw.Draw(C)
        for i,w in enumerate(('przed','po')):
            im=Image.open(f'{S}nogi2-kl-{w}/{s}-bok-{k:04d}.png').convert('RGB'); W,H=im.size
            im=im.crop((int(crop[0]*W),int(crop[1]*H),int(crop[2]*W),int(crop[3]*H)))
            z=min((FW//2-6)/im.width,(FH-40)/im.height); im=im.resize((int(im.width*z),int(im.height*z)))
            C.paste(im,(i*FW//2+(FW//2-im.width)//2,38+(FH-38-im.height)//2)); g.text((i*FW//2+8,8),('PRZED' if i==0 else 'PO')+f'  {t}  {k/60:.2f} s  4x wolniej',fill='white',font=F(16))
        fr.append(C)
    # każda scena trzy razy; ostatnia klatka stoi pół sekundy
    for _ in range(3):
        for j,C in enumerate(fr):
            for _ in range(8 if j==len(fr)-1 else 1): C.save(f'{S}nogi2-f/{n:05d}.png',compress_level=1); n+=1
    A=Image.new('RGB',(4*640,3*280))
    for j,C in enumerate(fr): A.paste(C.resize((640,280)),(j%4*640,j//4*280))
    A.save(f'{S}nogi2-ark-{s}.png')
out=S+'pm/nogi1/film-po-kontroli.mp4'
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','15','-i',S+'nogi2-f/%05d.png','-pix_fmt','yuv420p','-crf','20',out],check=True)
print(n/15,'s',os.path.getsize(out))
