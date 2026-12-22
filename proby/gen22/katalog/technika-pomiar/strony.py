"""Kąty łokcia i opuszczenia osobno dla lewej (0) i prawej (1) ręki; wzór z ../pomiar/katy_klipow.py."""
import json,re,math
R='/home/user/SpinalTap/packages/engine/src/renderer/clips/'
t=open(R+'body-clips.generated.ts').read(); B={m[1]:json.loads(m[2]) for m in re.finditer(r'^\s*(\w+): (\{.*\}),?\s*$',t,re.M)}
v=lambda a,i:a[i*3:i*3+3]
def ang(a,b):
    d=sum(x*y for x,y in zip(a,b))/(math.hypot(*a)*math.hypot(*b) or 1); return math.degrees(math.acos(max(-1,min(1,d))))
P=lambda l,p:sorted(l)[min(len(l)-1,int(p*len(l)))]
cud=['idle','idleM','idleM3','idleM4','idleM5','idleShift','phoneTalk','phonePace','phoneText','smoke','tablet','carryBagIdle','carryBagWalk','carryBoxIdle','carryBoxWalk','drunkIdle','drunkIdle2','drunkTurn','talkHappy','talkAngry','talkShake','talkNod','talkDismiss','carDrive','crouchIdle','ladder','ladderTop','punch','rifleAim','guardBody','carHorn']
for n in cud:
    c=B.get(n)
    if not c or not c['arms']: print(n,'brak'); continue
    o=[]
    for s,sg in ((0,-1),(1,1)):
        el=[];ad=[]
        for f in range(c['frames']):
            r=c['arms'][f*18:f*18+18];u,fo=v(r,s*3),v(r,s*3+1);el.append(ang(u,fo));ad.append(math.degrees(math.atan2(-u[1],u[0]*sg)))
        o+=[min(ad),P(ad,.5),max(ad),P(el,.5),max(el)]
    print('%-14s L opuszcz %4.0f %4.0f %4.0f łokieć med %4.0f max %4.0f | P opuszcz %4.0f %4.0f %4.0f łokieć med %4.0f max %4.0f'%(n,*o))
