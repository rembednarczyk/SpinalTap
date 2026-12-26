import subprocess,re,sys,json
V='/tmp/claude-0/s/999399459739/scratchpad/';W=V+'v4-mut/';R=W+'packages/engine/src/renderer/'
A,C,O='arm-clear.ts','character-animation.ts','arm-room.ts'
J=['arm-jog'];JR=['arm-jog','arm-rest'];ALL=['arm-jog','arm-rest','arm-close','arm-room']
M=[
('kucki: trucht mimo kucania',C,'jogOf(speed) * (1 - c)','jogOf(speed)',ALL+['characters']),
('pierwsza klatka truchtu od 0',O,'jogs.get(rig) ?? to','jogs.get(rig) ?? 0',ALL),
('łokcie do środka zamiast na zewnątrz',C,'outBy(side, to.turn * w)','outBy(side, -to.turn * w)',J),
('parasol: ręka biegnie',C,'const left = rig.leftHold ? 0 : ','const left = ',ALL+['activities','characters']),
('zła noga po obu stronach',A,'const bad = side === 0 ? limp : 0','const bad = limp',J),
('zła noga prawa',A,'const bad = side === 0 ? limp : 0','const bad = side === 1 ? limp : 0',J),
('fałdy bez spódnicy',A,'Math.max(LIMPS.folds, room.flare)','LIMPS.folds',J),
('trucht liniowo',C,'smooth(easeJog(rig, jogOf(speed) * (1 - c), dt * JOG_EASE))','easeJog(rig, jogOf(speed) * (1 - c), dt * JOG_EASE)',J),
('stojący ranny jak idący',A,'hurt * (1 - shown.still) * (1 - jog)','hurt * (1 - jog)',JR),
('wykładnik 2',A,'shown.rests[side] ** 4','shown.rests[side] ** 2',['arm-rest']),
('wykładnik 12',A,'shown.rests[side] ** 4','shown.rests[side] ** 12',['arm-rest']),
('wymach z nogą tej strony',O,'armX: 0.7 - swing * 0.5','armX: 0.7 + swing * 0.5',J),
('łokieć odwrotnie',O,'elbowX: -1.3 + swing * 0.2','elbowX: -1.3 - swing * 0.2',J),
('prawa w fazie lewej',C,'jogIn(rig, 1, -swing, run, jog * right)','jogIn(rig, 1, swing, run, jog * right)',J),
]
sel=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(len(M))
if 0 in sel: (subprocess.run(['bash',V+'v4-fix.sh']),subprocess.run(['bash',V+'v4-film.sh']))
for i in sel:
    n,f,a,b,t=M[i];s=open(R+f).read();assert s.count(a)==1,(n,s.count(a))
    open(R+f,'w').write(s.replace(a,b))
    try:
        p=subprocess.run(['npx','vitest','run','--bail','1']+['packages/engine/test/%s.test.ts'%x for x in t],cwd=W,capture_output=True,text=True)
        o=re.sub(r'\x1b\[[0-9;]*m','',p.stdout+p.stderr);x=re.findall(r'(?:FAIL|×) .*',o)[:1];e=re.findall(r'AssertionError.*',o)[:1]
        open(V+'v4-mut.log','a').write(json.dumps([i,n,'PADA' if p.returncode else 'PRZECHODZI',x,e],ensure_ascii=False)+'\n')
    finally: open(R+f,'w').write(s)
