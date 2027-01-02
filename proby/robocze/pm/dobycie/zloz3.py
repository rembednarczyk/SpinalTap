import os,json,subprocess
from PIL import Image,ImageDraw,ImageFont
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
films=json.load(open(D+'film3.json')); ST={'stoi':'stoi','bieg':'bieg','kuca':'kuca'}; BR={'palka':'pałka'}
def nazwa(n):
    a,b=n.split('-')
    if a=='przerw': return {'unik':'karabin, przerwanie: unik','cios2':'ostrze, przerwanie: cios','smierc':'pałka, przerwanie: śmierć','smierc2':'ostrze, przerwanie: śmierć','drabina':'karabin, przerwanie: drabina'}[b]
    if a=='oczy': return f'z oczu, {BR.get(b,b)}'
    return f'Seki, {BR.get(a,a)}, {b}' if b in ST else {'zmiana-karabin':'Seki, zmiana pistoletu na karabin','policjant-karabin':'policjant, karabin','policjant-palka':'policjant, pałka','ganger-pistolet':'ganger, pistolet','ganger-palka':'ganger, pałka'}[n]
def kadr(n,i,slow):
    A=Image.new('RGB',(1280,720))
    for k,v in enumerate(('przed','po')): A.paste(Image.open(f'{D}kl-{v}/{n}/{i:04d}.jpg'),(640*k,0))
    d=ImageDraw.Draw(A); d.line((640,0,640,720),fill=(255,255,255),width=2)
    for x,t in((14,'dziś'),(654,'nowe'),(14,None)):
        y=12 if t else 680; t=t or nazwa(n)+(', 4 razy wolniej' if slow else ', tempo gry'); w=d.textlength(t,font=F); d.rectangle((x-4,y-3,x+w+6,y+30),fill=(15,15,22)); d.text((x,y),t,font=F,fill=(255,255,255))
    return A
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','60','-i','-','-c:v','libx264','-crf','25','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart',D+'film3.mp4'],stdin=subprocess.PIPE)
for n in films:
    for slow in(0,1):
        for i in range(88):
            b=kadr(n,i,slow).tobytes()
            for _ in range(4 if slow else 1): p.stdin.write(b)
p.stdin.close(); print('film',p.wait())
K=[6,10,12,14,16,18,20,22,24,28]; R=['pistolet-stoi','karabin-stoi','ostrze-stoi','ostrze-kuca','palka-stoi','oczy-pistolet','karabin-bieg','policjant-palka','ganger-palka','ganger-pistolet','przerw-smierc2','przerw-drabina']
w,h=160,180; A=Image.new('RGB',(w*10,(h+4)*2*len(R))); d=ImageDraw.Draw(A); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
for r,n in enumerate(R):
    for k,v in enumerate(('przed','po')):
        for c,i in enumerate(K):
            y=(2*r+k)*(h+4); A.paste(Image.open(f'{D}kl-{v}/{n}/{i:04d}.jpg').resize((w,h)),(c*w,y))
            d.text((c*w+4,y+4),f'{"dziś" if v=="przed" else "nowe"} {(i-6)/60:.2f} s'+('\n'+nazwa(n) if c==0 else ''),font=f,fill=(255,235,120))
A.save(D+'ark3.png'); print('arkusz',A.size)
