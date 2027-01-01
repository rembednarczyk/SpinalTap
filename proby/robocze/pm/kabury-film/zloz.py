from PIL import Image,ImageDraw,ImageFont
import os,shutil,subprocess
F='/tmp/claude-0/s/999399459739/scratchpad/pm/kabury-film/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','30','-i','-','-c:v','libx264','-crf','26','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart',F+'kabury-film.mp4'],stdin=subprocess.PIPE)
n=0
def put(d,i,text,rep=1):
    global n
    im=Image.open(f'{F}kl/{d}/{i:04d}.jpg').convert('RGB'); dr=ImageDraw.Draw(im)
    w=dr.textlength(text,font=f); dr.rectangle((16,16,36+w,58),fill=(15,15,22)); dr.text((26,22),text,font=f,fill=(255,255,255))
    b=im.tobytes()
    for _ in range(rep): p.stdin.write(b); n+=1
for d,t in (('1chod','chód: pistolet, ostrze i karabin schowane'),('2bieg','bieg: pistolet, pałka i strzelba schowane')):
    for i in range(0,240,4): put(d,i,t)
for d,t in (('3pistolet','pistolet z kabury'),('4palka','pałka z pętli'),('5karabin','karabin z pleców'),('6ostrze','ostrze z pochwy')):
    for i in range(0,276,4): put(d,i,t)
    for i in range(54,120): put(d,i,t+(', stop: ostatnia chwila na ciele' if i==83 else ', stop: już w dłoni' if i==84 else ', 4 razy wolniej'), 30 if i in(83,84) else 1)
p.stdin.close(); print(p.wait(),n/30,'s')
