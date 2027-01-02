import json,subprocess,sys
from PIL import Image,ImageDraw,ImageFont
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'; T=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s); F=T(24)
NA={'oczy-ostrze':'z oczu, ostrze','oczy-palka':'z oczu, pałka','przerw-cios2':'ostrze, w połowie dobycia: cios','przerw-smierc2':'ostrze, w połowie dobycia: śmierć','pistolet-stoi':'Seki, pistolet','karabin-stoi':'Seki, karabin','ostrze-stoi':'Seki, ostrze','palka-stoi':'Seki, pałka'}
V=(('dzis','dziś'),('r3','runda 3'),('po','runda 4'))
pic=lambda v,n,i:Image.open(f'{D}k4-{v}/{n}/{i:04d}.jpg')
def kadr(n,i,slow):
    A=Image.new('RGB',(1920,720)); d=ImageDraw.Draw(A)
    for k,(v,_) in enumerate(V): A.paste(pic(v,n,i),(640*k,0))
    for x in(640,1280): d.line((x,0,x,720),fill=(255,255,255),width=2)
    for x,y,t in [(14+640*k,12,t) for k,(_,t) in enumerate(V)]+[(14,680,NA[n]+(', 4 razy wolniej' if slow else ', tempo gry'))]:
        w=d.textlength(t,font=F); d.rectangle((x-4,y-3,x+w+6,y+30),fill=(15,15,22)); d.text((x,y),t,font=F,fill=(255,255,255))
    return A
def film():
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x720','-r','60','-i','-','-c:v','libx264','-crf','25','-preset','medium','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',D+'film4.mp4'],stdin=subprocess.PIPE)
    for n in NA:
        for slow in(0,1):
            for i in range(88):
                b=kadr(n,i,slow).tobytes()
                for _ in range(4 if slow else 1): p.stdin.write(b)
    p.stdin.close(); print('film',p.wait())
def ark(names,out,K=None):
    f=T(13); w,h=160,180; R=[(n,v,t) for n in names for v,t in V]; A=Image.new('RGB',(w*10,(h+4)*len(R))); d=ImageDraw.Draw(A)
    for r,(n,v,t) in enumerate(R):
        ks=K or ([17,18,19,21,23,25,28,32,38,46] if 'smierc' in n else [21,22,23,25,27,28,29,30,32,38] if 'przerw' in n else [7,9,11,13,15,17,19,21,61,70] if 'oczy' in n else [6,10,12,14,16,18,20,22,24,28])
        for c,i in enumerate(ks):
            A.paste(pic(v,n,i).resize((w,h)),(c*w,r*(h+4))); d.text((c*w+4,r*(h+4)+4),f'{t} {(i-6)/60:.2f} s'+('\n'+NA[n].replace('w połowie dobycia: ','') if c==0 else ''),font=f,fill=(255,235,120),stroke_width=2,stroke_fill=(10,10,15))
    A.save(D+out); print(A.size)
if __name__=='__main__':
    if sys.argv[1:]: ark(sys.argv[2:],sys.argv[1])
    else: film(); ark(list(NA),'ark4.png')
