import subprocess
from PIL import Image,ImageDraw,ImageFont
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'; T=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s); F=T(24)
NA={'przerw-smierc2':'ostrze, w połowie dobycia: śmierć','karabin-stoi':'Seki, karabin','palka-stoi':'Seki, pałka'}
V=(('f4','film 4'),('r6','teraz')); pic=lambda v,n,i:Image.open(f'{D}k5-{v}/{n}/{i:04d}.jpg')
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','60','-i','-','-c:v','libx264','-crf','24','-preset','medium','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',D+'film5.mp4'],stdin=subprocess.PIPE)
for n in NA:
    for slow in(0,1):
        for i in range(88):
            A=Image.new('RGB',(1280,720)); d=ImageDraw.Draw(A)
            for k,(v,t) in enumerate(V): A.paste(pic(v,n,i),(640*k,0))
            d.line((640,0,640,720),fill=(255,255,255),width=2)
            for x,y,t in [(14,12,V[0][1]),(654,12,V[1][1]),(14,680,NA[n]+(', 4 razy wolniej' if slow else ', tempo gry'))]:
                w=d.textlength(t,font=F); d.rectangle((x-4,y-3,x+w+6,y+30),fill=(15,15,22)); d.text((x,y),t,font=F,fill=(255,255,255))
            b=A.tobytes()
            for _ in range(4 if slow else 1): p.stdin.write(b)
p.stdin.close(); print('film',p.wait())
K={'przerw-smierc2':[17,18,19,21,23,25,28,32,38,46],'oczy-ostrze':[7,9,11,13,15,17,19,21,61,70],'karabin-stoi':[10,14,17,19,20,21,22,24,70,74],'palka-stoi':[10,14,16,18,19,20,22,24,28,64],'palka-kuca':[12,14,16,18,19,20,21,22,24,64]}
NA.update({'oczy-ostrze':'z oczu, ostrze','palka-kuca':'pałka w kucki'}); f=T(13); w,h=160,180
A=Image.new('RGB',(1600,(h+4)*10)); d=ImageDraw.Draw(A); r=0
for n in K:
    for v,t in V:
        for c,i in enumerate(K[n]): A.paste(pic(v,n,i).resize((w,h)),(c*w,r*(h+4))); d.text((c*w+4,r*(h+4)+4),f'{t} {(i-6)/60:.2f} s'+('\n'+NA[n].replace('w połowie dobycia: ','') if c==0 else ''),font=f,fill=(255,235,120),stroke_width=2,stroke_fill=(10,10,15))
        r+=1
A.save(D+'ark5.png'); print(A.size)
