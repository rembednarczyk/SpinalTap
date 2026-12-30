from PIL import Image
import numpy as np
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c/'
o=lambda p:np.asarray(Image.open(P+p).convert('RGB')).astype(float)
def s(n,p,b):
    a=o(p)[b[1]:b[3],b[0]:b[2]].reshape(-1,3); v=a.max(1)/255; sat=((a.max(1)-a.min(1))/np.maximum(a.max(1),1)).mean()
    print(f"{n:34s} rgb {a.mean(0).round()} medV {np.median(v):.2f} p90 {np.percentile(v,90):.2f} sat {sat:.2f} czern(<30) {(a.max(1)<30).mean()*100:.1f}%")
for w,p in(('r4','po5/r4/'),('n','po5/n/')):
    s(w+' tarcza kart3',p+'kart3-22.png',(570,280,712,410))
    s(w+' pole tarczy',p+'kart3-22.png',(612,325,668,392))
    s(w+' tarcza ulica13',p+'ulica13-22.png',(616,336,664,392))
    s(w+' tarcza dzien',p+'front8-13.png',(602,200,680,290))
    s(w+' drewno',p+'front8-22.png',(570,600,630,655))
    s(w+' cokol',p+'front8-22.png',(480,570,524,660))
    s(w+' sciana parteru',p+'front8-22.png',(300,610,460,655))
    s(w+' fryz ulica13',p+'ulica13-22.png',(565,404,708,420))
    s(w+' fryz dzien',p+'front8-13.png',(518,312,762,334))
    s(w+' kamien dzien',p+'front8-13.png',(486,300,800,306))
    s(w+' pole sieci',p+'front8-22.png',(535,30,617,190))
s('wzor fryz','ocena3/wz-portal.png',(745,325,995,350))
s('wzor tarcza','ocena3/wz-portal.png',(805,185,900,285))
