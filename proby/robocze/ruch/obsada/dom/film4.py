import os,subprocess
from PIL import Image,ImageDraw,ImageFont
O='/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/';K=O+'klatki4/'
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
B,C=f(24),f(20)
S=[('07','Ume, chód',1),('09','Ume, bieg, 2 razy wolniej',2),('26','Ume, wstawanie',1),('27','Ume, wstawanie, od tyłu',1),('30','Sachiko, chód',1),('31','Sachiko, bieg, 2 razy wolniej',2),('29','Sachiko, wstawanie',1),('32','Kiku, chód',1),('33','Kiku, bieg, 2 razy wolniej',2),('34','Kiku, wstawanie',1),('35','Setsuko, chód',1),('36','Setsuko, bieg, 2 razy wolniej',2),('37','Setsuko, wstawanie',1)]
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',O+'film4.mp4'],stdin=subprocess.PIPE)
n=0;kl=[]
for s,name,slow in S:
    cols=['dzis','przyjete','nowe']; L={c:sorted(x for x in os.listdir(K+f'{s}-{c}') if x.endswith('.jpg')) for c in cols}
    N=min(map(len,L.values())); kl.append((s,name,n,N*slow,{c:len(v) for c,v in L.items()}))
    for i in range(N):
        im=Image.new('RGB',(1280,720),(18,20,28)); d=ImageDraw.Draw(im)
        for j,(c,t) in enumerate(zip(cols,['dziś','przyjęte','po poprawkach'])):
            a=Image.open(K+f'{s}-{c}/{L[c][i]}').convert('RGB')
            a=a.crop((104,0,536,640+0)) if False else a.crop((92,0,548,720)) if s not in('26','27','29','34','37') else a.crop((0,60,640,660))
            w=422; h=round(a.height*w/a.width); a=a.resize((w,h),Image.LANCZOS)
            if h>640: a=a.crop((0,(h-640)//2,w,(h-640)//2+640)); h=640
            im.paste(a,(4+j*426,48+(640-h)//2)); d.text((4+j*426+211,24),t,font=B,fill=(235,235,240),anchor='mm')
        d.text((640,704),name,font=C,fill=(200,200,210),anchor='mm')
        for _ in range(slow): im.save(p.stdin,'JPEG',quality=93); n+=1
p.stdin.close(); p.wait()
for k in kl: print(k)
print(n,'klatek',n/30,'s')
