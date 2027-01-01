import json
W='/home/user/SpinalTap/.claude/worktrees/kop-sprint/'
C='packages/engine/src/renderer/clips/'; V='packages/engine/src/camera/'
T=lambda *n:['packages/engine/test/%s.test.ts'%x for x in n]
M=[
('kopnięcie w sprincie jak gangera',C+'move-clips.ts','return own || air ? "kickFlying" : "kickRound";','return air ? "kickFlying" : "kickRound";',T('move-clips')),
('bez wybicia',C+'move-clips.ts','high: 0.16 }','high: 0.01 }',T('move-clips')),
('wybicie kończy się za późno',C+'move-clips.ts','after: 0.24,','after: 0.5,',T('move-clips')),
('wybicie także w skoku',C+'move-clips.ts','sw.own && !sw.air ?','sw.own ?',T('move-clips')),
('wybicie także u gangera',C+'move-clips.ts','sw?.move === "kick" && sw.own','sw?.move === "kick"',T('move-clips')),
('biodra za stopami w kopnięciu',C+'move-clips.ts','if ((flying && !sw.air) || outOfLanding.has(sw)) freeHips','if (outOfLanding.has(sw)) freeHips',T('kick-sprint')),
('stopy biorą biodra mimo freeHips',C+'full-feet.ts',' * (1 - shown.free);',';',T('kick-sprint')),
('freeHips zostaje na następną klatkę',C+'full-pose.ts','s.rise = s.free = 0;','s.rise = 0;',T('kick-sprint')),
('przerwane wybicie znika w klatce',C+'air-clips.ts','if (hopped && hopped !== rig.swing) calmOver(rig, KICK_IN);','',T('kick-sprint')),
('wybicie nie odejmuje skoku',C+'move-clips.ts','hopOf(sw) * (1 - rig.airBlend)','hopOf(sw)',T('kick-sprint')),
('kopnięcie nie ustępuje przewrotowi',C+'move-clips.ts','(1 - rig.knockout) * (1 - rollWeight(rig.roll, rig.full));','(1 - rig.knockout);',T('kick-sprint')),
('wybicie zostaje w przewrocie',C+'move-clips.ts','hopOf(sw) * (1 - rig.airBlend) * (1 - rollWeight(rig.roll, rig.full))','hopOf(sw) * (1 - rig.airBlend)',T('kick-sprint')),
('oko nie idzie w górę',V+'camera-rig.ts',' + this.meleeView.up * own;',';',T('fpp-kick')),
('oko idzie w górę przy wyłączonym ruchu kamery',V+'camera-rig.ts','this.meleeView.up * own','this.meleeView.up',T('fpp-kick')),
('oko spada od razu po trafieniu',V+'view-melee.ts','this.up - DOWN * dt','0',T('fpp-kick')),
('oko wisi po trafieniu',V+'view-melee.ts','const DOWN = 2;','const DOWN = 0.2;',T('fpp-kick')),
('wybicie oka także z bronią w ręce',V+'view-melee.ts','this.swing && this.fists ? hopOf','this.swing ? hopOf',T('fpp-kick')),
]
out={'opis':'G-2368: kopnięcie ze skoku także w sprincie, z wybiciem tylko w obrazie.','testy':T('kick-sprint','move-clips','fpp-kick'),'mutacje':[]}
for n,p,a,b,t in M:
    c=open(W+p,encoding='utf-8').read().count(a); print(c,n) if c!=1 else None
    out['mutacje'].append({'nazwa':n,'plik':p,'tekst':a,'zamiana':b,'oczekiwanie':'pada','testy':t})
json.dump(out,open(W+'docs/mutacje/g-2368.json','w',encoding='utf-8'),ensure_ascii=False,indent=1); open(W+'docs/mutacje/g-2368.json','a').write('\n')
