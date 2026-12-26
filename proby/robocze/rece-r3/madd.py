import json
P='docs/mutacje/rece-w-ciele.json'
m=json.load(open(P)); R='packages/engine/src/renderer/'
A,B,C=R+'arm-clear.ts',R+'arm-room.ts',R+'character-animation.ts'
J=['packages/engine/test/arm-jog.test.ts']; Q=['packages/engine/test/arm-rest.test.ts']
for x in m['mutacje']:
    for a,b in [('folds: foldsOf(side), off, pad,','* bad * limp, off, pad,'),]:
        if x['tekst']=='build, down, ahead, folds: foldsOf(side), off, pad,':
            x['zamiana']=x['zamiana'].replace('build, down, ahead, folds: foldsOf(side), ','* bad * limp, '); x['tekst']='* bad * limp, off, pad,'
new=[]
def add(n,f,t,z,ts=J): new.append(dict(nazwa=n,plik=f,tekst=t,zamiana=z,testy=ts))
L='opens: 3, closes: 8, out: 0.05, folds: 0.5, skirt: 0.01'
for n,z in [('LIMPS.opens 1','opens: 1, closes: 8, out: 0.05, folds: 0.5, skirt: 0.01'),('LIMPS.opens 9','opens: 9, closes: 8, out: 0.05, folds: 0.5, skirt: 0.01'),
 ('LIMPS.closes 1','opens: 3, closes: 1, out: 0.05, folds: 0.5, skirt: 0.01'),('LIMPS.closes 24','opens: 3, closes: 24, out: 0.05, folds: 0.5, skirt: 0.01'),
 ('LIMPS.out 0','opens: 3, closes: 8, out: 0, folds: 0.5, skirt: 0.01'),('LIMPS.out 0,15','opens: 3, closes: 8, out: 0.15, folds: 0.5, skirt: 0.01'),
 ('LIMPS.folds 0','opens: 3, closes: 8, out: 0.05, folds: 0, skirt: 0.01'),('LIMPS.folds 1','opens: 3, closes: 8, out: 0.05, folds: 1, skirt: 0.01'),
 ('LIMPS.skirt 0','opens: 3, closes: 8, out: 0.05, folds: 0.5, skirt: 0'),('LIMPS.skirt 0,03','opens: 3, closes: 8, out: 0.05, folds: 0.5, skirt: 0.03')]: add(n,A,L,z)
add('ranny idzie: zapas chodu zostaje',A,'(1 - Math.max(limp, jog * (1 - hurt)))','(1 - jog * (1 - hurt))')
add('ranny biegnie: ręce chodzą jak w chodzie',A,'hurt * (1 - shown.still) * (1 - jog);','hurt * (1 - shown.still);')
add('ranny biegnie: zapas jak u biegnącego',A,'ROOM.jog * jog * (1 - hurt)','ROOM.jog * jog')
add('ROOM.jog 0',A,'jog: -0.005 }','jog: 0 }'); add('ROOM.jog -0,03',A,'jog: -0.005 }','jog: -0.03 }')
add('trucht: ręka wraca wolno jak w sprincie',A,' * (1 - eased(rig.jog ?? 0))) * (s.bag',') * (s.bag')
for n,z in [('JOGS.from 1','from: 1, full: 3, to: 4.5, gone: 5.5'),('JOGS.from 2,6','from: 2.6, full: 3, to: 4.5, gone: 5.5'),('JOGS.full 2,4','from: 2, full: 2.4, to: 4.5, gone: 5.5'),('JOGS.full 4','from: 2, full: 4, to: 4.5, gone: 5.5'),
 ('JOGS.to 3,5','from: 2, full: 3, to: 3.5, gone: 5.5'),('JOGS.to 5,3','from: 2, full: 3, to: 5.3, gone: 5.5'),('JOGS.gone 4,8','from: 2, full: 3, to: 4.5, gone: 4.8'),('JOGS.gone 7','from: 2, full: 3, to: 4.5, gone: 7')]: add(n,B,'from: 2, full: 3, to: 4.5, gone: 5.5',z)
g='armX: 0.7 - swing * 0.5, turn: 0.35, elbowX: -1.3 + swing * 0.2'
for n,a,b in [('trucht: ramię mniej w tył 0,35','0.7','0.35'),('trucht: ramię w tył 1,4','0.7','1.4'),('trucht: wymach 0,25','swing * 0.5','swing * 0.25'),('trucht: wymach 1','swing * 0.5','swing * 1'),
 ('trucht: łokcie na boki, skręt 0','turn: 0.35','turn: 0'),('trucht: skręt 1','turn: 0.35','turn: 1'),('trucht: łokieć 0,65','-1.3','-0.65'),('trucht: łokieć 2,2','-1.3','-2.2'),('trucht: łokieć stały','swing * 0.2','swing * 0.05'),('trucht: łokieć 0,6 wymachu','swing * 0.2','swing * 0.6')]: add(n,B,g,g.replace(a,b))
add('JOG_EASE 1',C,'JOG_EASE = 3;','JOG_EASE = 1;'); add('JOG_EASE 12',C,'JOG_EASE = 3;','JOG_EASE = 12;')
add('trucht tylko lewą',C,'jogIn(rig, 1, -swing, run, jog * right);',''); add('trucht tylko prawą',C,'jogIn(rig, 0, swing, run, jog * left * (1 - reloadDown(rig)));','')
add('przeładowanie w truchcie: dłoń zostaje w truchcie',C,'jog * left * (1 - reloadDown(rig))','jog * left')
add('trucht: ręka z pistoletem biegnie jak wolna',C,'jogIn(rig, 1, -swing, run, jog * right);','jogIn(rig, 1, -swing, run, jog);')
add('trucht: ręka pod pistoletem przy celowaniu biegnie',C,'jogIn(rig, 0, swing, run, jog * left * (1','jogIn(rig, 0, swing, run, jog * (1')
add('ranny staje: odsuwanie przed położeniem na udzie',A,'(1 - shown.rests[side] ** 4)','(1 - shown.rests[side])',Q)
add('ranny staje: odsuwanie do końca drogi',A,'(1 - shown.rests[side] ** 4)','1',Q)
names={x['nazwa'] for x in m['mutacje']}
m['mutacje']=[x for x in m['mutacje'] if x['nazwa'] not in {y['nazwa'] for y in new}]+new
open(P,'w').write(json.dumps(m,ensure_ascii=False,indent=1)+'\n'); print(len(new))
