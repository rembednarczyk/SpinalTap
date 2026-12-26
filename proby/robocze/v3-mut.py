import subprocess,re,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'; R=S+'v3-mut/'; D='packages/engine/src/renderer/'; T='packages/engine/test/arm-%s.test.ts'
A,B,H,C,AC,AP,CA,RIG=D+'arm-clear.ts',D+'body-now.ts',D+'hands-on-thighs.ts',D+'clips/activity-clips.ts',D+'character-activities.ts',D+'clips/body-pose.ts',D+'character-animation.ts',D+'melee-poses.ts'
M=[
("broń: ręka wolna",A,"if (!rig.aiming) return free;","return free;","flung room"),
("drabina: ręce wolne",A,"(1 - rig.climbBlend) * (1 - rig.knockout)","(1 - rig.knockout)","flung"),
("nieprzytomny: ręce wolne",A,"(1 - rig.climbBlend) * (1 - rig.knockout)","(1 - rig.climbBlend)","flung"),
("zajęte ręce (chwyt, ciało na barku) wolne",A,"if (rig.handsBusy || ","if (","flung"),
("parasol: lewa wolna",A," || (side === 0 && rig.leftHold)","","flung load close room"),
("ranny opiera tylko lewą",AP,"* free) as [number, number], KNEES","* free).map((x, i) => (i ? 0 : x)) as [number, number], KNEES","rest"),
("ranny opiera tylko prawą",AP,"* free) as [number, number], KNEES","* free).map((x, i) => (i ? x : 0)) as [number, number], KNEES","rest"),
("siad: na udzie tylko lewa",H,"hands[1] + (1 - hands[1]) * w]","0]","rest"),
("siad: na udzie tylko prawa",H,"[left, right] = [hands[0] + (1 - hands[0]) * w,","[left, right] = [0,","rest"),
("HALF_BENT 1",AP,"HALF_BENT = 0.5;","HALF_BENT = 1;","rest poses"),
("IN 0,6",H,"[0.2, 0.15]","[0.6, 0.15]","rest"),
("DIP -0,5",H,"[0.2, 0.15]","[0.2, -0.5]","rest"),
("ASIDE -0,04",H,"ASIDE = 0.02","ASIDE = -0.04","rest"),
("STRETCH 1,3",H,"[0.1, 0.97]","[0.1, 1.3]","rest"),
("szew palenia, over 2,4",C,"over: 0.8, to: 0.4","over: 2.4, to: 0.4","rest poses"),
("szew palenia, to 1,2",C,"over: 0.8, to: 0.4","over: 0.8, to: 1.2","rest poses"),
("ranna w siadzie: od razu LAP",H,"far + (LAP - far) * w","LAP","rest"),
("siad: w zamiast w*w",AC,"w * w * seatedShare(b)","w * seatedShare(b)","rest"),
("OPENS 1,8",A,"[0.6, 0.25, 0.3, 0.6]","[1.8, 0.25, 0.3, 0.6]","close poses rest"),
("BACK_IN 0,9",A,"[0.6, 0.25, 0.3, 0.6]","[0.6, 0.25, 0.9, 0.6]","close poses rest"),
("BACK_OUT 1,8",A,"[0.6, 0.25, 0.3, 0.6]","[0.6, 0.25, 0.3, 1.8]","close poses rest"),
("MOST_BACK 0,75",A,"[0.05, 0.4, 0.25]","[0.05, 0.4, 0.75]","close poses rest"),
("LEAST_OUT 0",A,"[0.05, 0.4, 0.25]","[0, 0.4, 0.25]","close poses rest"),
("LADEN 0 (torba)",A,"LADEN = 0.1;","LADEN = 0;","load"),
("RUNS.over 0,4",A,"over: 1.4 }","over: 0.4 }","close room"),
("LEG_FROM/FULL ×3",B,"[-0.03, 0.08]","[-0.09, 0.24]","close poses"),
("KNEE 0,2",B,"[0.08, 0.06, 0.5]","[0.08, 0.06, 0.2]","poses rest close"),
("zasłona: lewa do ciała",RIG,"outBy(0, 0.45)","outBy(0, -0.45)","signs flung lean room"),
("palec tylko z lewej dłoni (OF_HAND znak strony)",D+'hand-spots.ts',"side * OF_HAND + finger","finger","load close"),
("lewa ranna 3 cm dalej",A,"hurt: rig.hurt ?? 0,","hurt: (rig.hurt ?? 0) * (side === 0 ? 15 : 1),","poses rest"),
("prawa ranna 3 cm dalej",A,"hurt: rig.hurt ?? 0,","hurt: (rig.hurt ?? 0) * (side === 1 ? 15 : 1),","poses rest"),
]
a,b=int(sys.argv[1]),int(sys.argv[2])
for i,(n,p,f,t,ts) in list(enumerate(M))[a:b]:
    p=R+p; s=open(p).read()
    if s.count(f)!=1: print(i,n,'ILE',s.count(f),flush=True); continue
    if len(sys.argv)>3: continue
    open(p,'w').write(s.replace(f,t))
    try: r=subprocess.run(['timeout','500','npx','vitest','run','--bail','1',*[T%x for x in ts.split()]],cwd=R,capture_output=True,text=True)
    finally: open(p,'w').write(s)
    o=r.stdout+r.stderr; q=re.findall(r'Tests\s+(.*)',o); why=re.findall(r'(FAIL .*|AssertionError.*)',o)[:2]
    print(i,n,'=>','pada' if r.returncode==1 and 'failed' in ''.join(q) else 'PRZECHODZI' if r.returncode==0 else f'kod {r.returncode}',q,[w[-140:] for w in why],flush=True)
