import subprocess,re,json
V='/tmp/claude-0/s/999399459739/scratchpad/';W=V+'v4-fix/';R=W+'packages/engine/src/renderer/'
A,C,O='arm-clear.ts','character-animation.ts','arm-room.ts'
L='const left = rig.leftHold ? 0 : rig.aiming ? 1 - rig.drawn * (rig.melee'
M=[('baza',None,'','',''),
('kucki: trucht mimo kucania',C,'jogOf(speed) * (1 - c)','jogOf(speed)','first frame'),
('pierwsza klatka truchtu od 0',O,'jogs.get(rig) ?? to','jogs.get(rig) ?? 0','first frame'),
('parasol: ręka biegnie',C,L,L.replace('rig.leftHold ? 0 : ',''),'holds something up'),
('zła noga po obu stronach',A,'const bad = side === 0 ? limp : 0','const bad = limp',''),
('zła noga prawa',A,'const bad = side === 0 ? limp : 0','const bad = side === 1 ? limp : 0',''),
]
for n,f,a,b,t in M:
    if f:
        s=open(R+f).read();assert s.count(a)==1,(n,s.count(a));open(R+f,'w').write(s.replace(a,b))
    try:
        p=subprocess.run(['npx','vitest','run','packages/engine/test/arm-jog.test.ts']+(['--bail','1'] if f else [])+(['-t',t] if t else []),cwd=W,capture_output=True,text=True)
        o=re.sub(r'\x1b\[[0-9;]*m','',p.stdout+p.stderr)
        open(V+'v4-mut.log','a').write(json.dumps(['B',n,'PADA' if p.returncode else 'PRZECHODZI',re.findall(r'(?:FAIL|×) .*',o)[:1],re.findall(r'(?:AssertionError|Error:).*',o)[:1],re.findall(r'Tests .*',o)[:1]],ensure_ascii=False)+'\n')
    finally:
        if f: open(R+f,'w').write(s)
