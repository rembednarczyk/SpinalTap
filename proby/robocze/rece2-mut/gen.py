import json
R='packages/engine/src/renderer/'; T='packages/engine/test/'
C,P,F,L,O=[T+f'arm-{x}.test.ts' for x in('close','poses','flung','load','room')]
m=[]
def g(f,old,new,name,*t): 
    s=open(R+f).read(); assert s.count(old)==1,(f,old,s.count(old))
    m.append({"nazwa":name,"plik":R+f,"tekst":old,"zamiana":new,"testy":list(t)})
def two(f,decl,a,b,*t):
    n=decl.split(' = ')[0]
    for v in(a,b): g(f,decl,f'{n} = {v};',f'{n.replace("const ","")} {v}',*t)
two('activity-poses.ts','ACTIVITY_BLEND_SECONDS = 0.3;','0.15','0.9',T+'activities.test.ts',F)
a='arm-clear.ts'
two(a,'STANDING = 0.6;','0.3','1.8',C,O)
two(a,'FIRST_STEPS = 12;','1','36',C,P,O)
two(a,'FIST = 4;','2','0',L)
two('arm-room.ts','const CUFF = 0.03;','0.015','0.09',L,C)
two('body-now.ts','OVER_JOINT = 3;','1','9',P,C)
b='body-room.ts'
two(b,'const CELL = 0.02;','0.01','0.06',C,P)
two(b,'HOLE = 4;','0','12',C,P)
two(b,'const KNOT = 0.03;','0.015','0.09',C,P)
two(b,'FAR = 0.12;','0.02','0.36',C,P,F)
two('carried-load.ts','const DOWN = 0.35;','-0.6','1.05',L)
two('carried-load.ts','ELBOW_OUT = 0.6;','0','1.8',L)
two('carried-load.ts','const ARM = 0.43;','0.215','1.29',L)
two('clips/activity-clips.ts','LADEN = 0.7;','0','2.1',L)
two('hand-spots.ts','HAND_THICK = 0.012;','0.004','0.036',C)
two('hand-spots.ts','OF_HAND = 6;','0','12',C,P,F,L)
def arr(f,old,new,name,*t): g(f,old,new,name,*t)
arr(a,'fore: 0.003, hand: 0.014, legs: 0.003, walk: 0.005','fore: 0.03, hand: 0.014, legs: 0.003, walk: 0.005','ROOM.fore 0,03',C)
arr(a,'fore: 0.003, hand: 0.014, legs: 0.003, walk: 0.005','fore: 0.003, hand: 0.014, legs: 0.03, walk: 0.005','ROOM.legs 0,03',C)
arr(a,'fore: 0.003, hand: 0.014, legs: 0.003, walk: 0.005','fore: 0.003, hand: 0.014, legs: 0.003, walk: 0.03','ROOM.walk 0,03',C)
arr(a,'fore: 0.003, hand: 0.014, legs: 0.003, walk: 0.005','fore: 0.003, hand: 0.014, legs: 0.003, walk: 0','ROOM.walk 0',C,P,F,L,O)
arr(a,'hand: 0.01, fore: 0.018','hand: 0.05, fore: 0.018','TOUCH.hand 0,05',C,P)
arr(a,'hand: 0.01, fore: 0.018','hand: 0.01, fore: 0.08','TOUCH.fore 0,08',C,P,L)
arr(a,'[0.5, 6, 3];','[0.1, 6, 3];','MOST_TURN 0,1',P,F)
arr(a,'[0.5, 6, 3];','[0.5, 3, 3];','FASTEST 3',P,F)
arr(a,'[0.5, 6, 3];','[0.5, 60, 3];','FASTEST 60',P,F,L); arr(a,'[0.5, 6, 3];','[0.5, 6, 1];','FASTEST_MOVING 1',C,P,F); arr(a,'[0.5, 6, 3];','[0.5, 6, 9];','FASTEST_MOVING 9',C); arr(a,'over: 1.4 }','over: 9 }','RUNS.over 9',C)
arr(a,'[40, 4];','[4, 4];','OUT 4',P,F)
arr(a,'[40, 4];','[40, 40];','BACK 40',P,F,L)
arr(a,'[0.6, 0.25, 0.3, 0.6]','[0.6, 2, 0.3, 0.6]','CLOSES 2',C,P,F,O)
arr(a,'[0.6, 0.25, 0.3, 0.6]','[0.6, 0.25, 0.02, 0.6]','BACK_IN 0,02',C)
arr(a,'[0.6, 0.25, 0.3, 0.6]','[0.6, 0.25, 0.3, 0.06]','BACK_OUT 0,06',C,P,F)
arr(a,'[0.05, 0.4, 0.25]','[0.05, 1.2, 0.25]','MOST_OUT 1,2',C,P,F,L)
arr(a,'[6 / 57.3, 9 / 57.3]','[0, 0]','AHEAD i SOFT 0',C)
arr(a,'[6 / 57.3, 9 / 57.3]','[25 / 57.3, 30 / 57.3]','AHEAD i SOFT ×3',C)
arr('body-now.ts','HIGH = Math.cos(1);','HIGH = Math.cos(0.3);','HIGH 0,3',C,P)
arr('body-now.ts','LIFTED = Math.cos(0.15);','LIFTED = Math.cos(0.9);','LIFTED 0,9',C,P)
json.dump({"opis":"rece: progi z obu stron","testy":[C],"mutacje":m},open('/tmp/claude-0/s/999399459739/scratchpad/rece2-mut/B.json','w'),ensure_ascii=False,indent=1);print(len(m))
