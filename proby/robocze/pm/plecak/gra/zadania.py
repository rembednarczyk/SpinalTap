import json,math,sys
M='/home/user/SpinalTap/.claude/worktrees/plecak/packages/app/public/models/'
def pole(file,cam,yaw,rozm,dzien=1,speed=0,game=None,steps=60):
    s=dict(width=rozm[0],height=rozm[1],columns=1,daylight=dzien,cells=[dict(label='',camera=cam,who=dict(badany=dict(yaw=yaw,speed=speed)),steps=steps)])
    if game: s['game']=game
    return dict(file=file,sheet=s)
KOL=dict(czarny='#1a1c21',brazowy='#3b2f25',wisniowy='#5a1f2a',granatowy='#2a3a4a',grafitowy='#45474d',koniak='#7a4a2a')
HINA=dict(scale=.74,variant=108,child=True,dress=dict(skin='#ecc9ad',hair='#3a7a9a',top='#e0a92e',bottom='#2a3340',tie='#e0a92e',topFrom=None,bottomFrom=None))
D=dict(ganger=dict(scale=1.04),kaito=dict(scale=1.01),civilian=dict(scale=.97),mori=dict(scale=.98))
D={k:dict(v,variant=104,dress=dict(skin='#ecc9ad',hair='#2b211c',top='#5a5f68',bottom='#2a3340',topFrom=None,bottomFrom=None)) for k,v in D.items()}
Y=dict(hina=.80,ganger=1.28,kaito=1.28,civilian=1.12)
def osoba(kto,kolor):
    s=json.loads(json.dumps(HINA if kto=='hina' else D[kto])); s['dress']['accessories']=[dict(id='bag',color=KOL[kolor])]
    return dict(plik=M+('civilian' if kto=='hina' else kto)+'.vrm',spec=s)
