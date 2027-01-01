import sys,re
W='(globalThis as unknown as { process: { stderr: { write(t: string): void } } }).process.stderr.write'
p=sys.argv[1]+'/body-pose.ts'; s=open(p,encoding='utf-8').read()
L=lambda n: f'{W}(`{n} ${{rig.body.position.y.toFixed(3)}} `)'
for f in ['poseAir(rig, whole.air)','poseMove(rig, s.fightStill, crouchShown(rig))']:
    assert s.count(f)==1,f; n=f[:8]; s=s.replace(f,f'({L("pre"+n)}, {f})')
a='  s.shift = shift + easeCuts('; s=s.replace(a,f'  {L("przedCut")}; {W}(`v ${{speed.toFixed(1)}} still ${{s.fightStill.toFixed(2)}} landing ${{rig.landing.toFixed(2)}} sw ${{rig.swing?.elapsed.toFixed(2)}} `);\n'+a)
b='  if (alive && rig.full) keepPelvis'; assert s.count(b)==1; s=s.replace(b,f'  {L("poCut")};\n'+b)
open(p,'w',encoding='utf-8').write(s)
p=sys.argv[1]+'/full-lean.ts'; s=open(p,encoding='utf-8').read()
s=s.replace('  fullFeet(rig, dt);\n','  '+L('przedStopy')+';\n  fullFeet(rig, dt);\n  '+L('poStopy')+f';\n  {W}("\\n");\n',1)
open(p,'w',encoding='utf-8').write(s)
