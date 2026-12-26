import json
R='packages/engine/src/renderer/'; T='packages/engine/test/'
C,P,F,L,O=[T+f'arm-{x}.test.ts' for x in('close','poses','flung','load','room')]
m=[]
def g(f,old,new,name,*t):
    s=open(R+f).read(); assert s.count(old)==1,(f,old,s.count(old))
    m.append({"nazwa":name,"plik":R+f,"tekst":old,"zamiana":new,"testy":list(t)})
a='arm-clear.ts'
s=open(R+a).read()
loop='for (const side of [0, 1] as const) {\n    shown.free[side] +='
g(a,loop,loop.replace('[0, 1]','[0]'),'tylko lewa ręka',C)
g(a,loop,loop.replace('[0, 1]','[1]'),'tylko prawa ręka',C)
g(a,'hand: ROOM' if 'hand: ROOM' in s else 'build, down, ahead, folds: foldsOf(side), off, pad,','build, down, ahead, folds: foldsOf(side), off: off + (side === 0 ? 0.03 : 0), pad,','lewa dłoń 3 cm dalej',C)
g(a,'build, down, ahead, folds: foldsOf(side), off, pad,','build, down, ahead, folds: foldsOf(side), off: off + (side === 1 ? 0.03 : 0), pad,','prawa dłoń 3 cm dalej',C)
g('body-now.ts','{ from: 0.8, over: 0.4, by: 0.024 }','{ from: 2.4, over: 0.4, by: 0.024 }','FOLDS.from 2,4',P)
g('body-now.ts','{ from: 0.8, over: 0.4, by: 0.024 }','{ from: 0.2, over: 0.4, by: 0.024 }','FOLDS.from 0,2',C,P)
g('carried-load.ts','h: 0.3, d: 0.26, drop: 0.09','h: 0.3, d: 0.26, drop: 0.27','BAG.drop 0,27',L)
g('character-activities.ts','const MOVING = 0.6;','const MOVING = 6;','MOVING 6',F) if False else None
json.dump({"opis":"rece: obie strony osobno","testy":[C],"mutacje":m},open('/tmp/claude-0/s/999399459739/scratchpad/rece2-mut/c1.json','w'),ensure_ascii=False,indent=1);print(len(m))
