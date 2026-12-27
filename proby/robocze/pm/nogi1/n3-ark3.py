import os,subprocess,shutil
from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
W=2200
def path(w,s,v,k):
    for d in (f'kl3-{w}',f'kl-{w}'):
        p=f'{P}/{d}/{s}-{v}-{k:04d}.png'
        if os.path.exists(p): return p
def crop(im,c): w,h=im.size; return im.crop((int(c[0]*w),int(c[1]*h),int(c[2]*w),int(c[3]*h)))
def strip(w,s,v,fr,c):
    ims=[crop(Image.open(path(w,s,v,k)).convert('RGB'),c) for k in fr]
    cw=(W-90)//len(ims); ch=int(ims[0].height*cw/ims[0].width)
    R=Image.new('RGB',(W,ch+4),(20,20,20)); g=ImageDraw.Draw(R); g.text((6,ch//2),w.upper(),fill='white',font=F(18))
    for i,(k,im) in enumerate(zip(fr,ims)):
        R.paste(im.resize((cw-4,ch),Image.LANCZOS),(90+i*cw,0)); g.text((96+i*cw,2),f'{k}  {k/60:.3f}',fill='yellow',font=F(13))
    return R
def head(t):
    R=Image.new('RGB',(W,34),(50,50,60)); ImageDraw.Draw(R).text((8,6),t,fill='white',font=F(18)); return R
BOOT=(.15,.55,.8,.93); FIGHT=(0,.1,1,.95); SEKI=(0,.12,.62,.93); COV=(.5,.2,1,.95)
S=[('Drugi cios pałką w miejscu: krok i zamach, 9 kolejnych klatek (trafienie 1,433 s)','palka-seki','bok',range(77,86),SEKI),
('Śmierć w zachwianiu od drugiego ciosu, 8 kolejnych klatek','palka-seki','bok',range(85,93),FIGHT),
('Dalszy upadek, co 4 klatki','palka-seki','bok',range(94,125,4),FIGHT),
('To samo po ciosach w biegu, 8 kolejnych klatek','palka-bieg','bok',range(109,117),FIGHT),
('Zatrzymanie z biegu, tylny but, 8 kolejnych klatek','stop','bok',range(88,96),BOOT),
('Za niską osłoną (po prawej): drugie trafienie 0,35 s po pierwszym, 8 kolejnych klatek','oslona-cios3','bok',range(140,148),COV),
('Za niską osłoną (po prawej): drugie trafienie 0,7 s po pierwszym, 6 kolejnych klatek','oslona-cios2','bok',range(150,156),COV)]
if __name__=='__main__':
    rows=[]
    for t,s,v,fr,c in S: rows+=[head(t),strip('przed',s,v,fr,c),strip('po',s,v,fr,c)]
    A=Image.new('RGB',(W,sum(r.height for r in rows))); y=0
    for r in rows: A.paste(r,(0,y)); y+=r.height
    A.save(P+'/ark3.png'); print(A.size)
    D=P+'/f3'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D); n=0; FW,FH=1280,560
    for t,s,v,a,b,c in [('Pałka Seki: drugi cios i upadek','palka-seki','bok',60,126,(0,0,1,1)),('Pałka w biegu i upadek','palka-bieg','bok',86,120,(0,0,1,1)),('Zatrzymanie z biegu, buty','stop','bok',80,112,(.0,.5,1,.95)),('Zatrzymanie z biegu','stop','bok',80,112,(0,0,1,1)),('Za osłoną, 2. trafienie po 0,35 s','oslona-cios3','bok',140,151,COV),('Za osłoną, 2. trafienie po 0,7 s','oslona-cios2','bok',150,155,COV)]:
        last={}
        for k in range(a,b+1):
            C=Image.new('RGB',(FW,FH),(20,20,20)); g=ImageDraw.Draw(C)
            for i,w in enumerate(('przed','po')):
                p=path(w,s,v,k)
                if p: last[w]=(p,k)
                q,kk=last[w]; im=crop(Image.open(q).convert('RGB'),c)
                z=min((FW//2-6)/im.width,(FH-40)/im.height); im=im.resize((int(im.width*z),int(im.height*z)))
                C.paste(im,(i*FW//2+(FW//2-im.width)//2,38+(FH-38-im.height)//2)); g.text((i*FW//2+10,8),f'{w.upper()}  {t}  {kk/60:.2f} s  (4x wolniej)',fill='white',font=F(16))
            for _ in range(10 if k==b else 1): C.save(f'{D}/{n:05d}.png',compress_level=1); n+=1
    r=subprocess.run(['ffmpeg','-y','-v','error','-framerate','15','-i',D+'/%05d.png','-c:v','libx264','-pix_fmt','yuv420p','-crf','18',P+'/film3.mp4']); print(n,r.returncode); shutil.rmtree(D)
