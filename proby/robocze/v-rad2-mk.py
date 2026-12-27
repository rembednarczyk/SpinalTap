import json,glob,os
d=json.load(open('docs/mutacje/radiowoz-ruch.json'))
D='packages/sim/src/world/police-driver.ts';P='packages/sim/src/systems/traffic-player-cars.ts';T='packages/sim/src/systems/police-stages.ts'
M=[('call bez aside',T,'!hunt && u.aside === 0 && most > PASS_SPEED','!hunt && most > PASS_SPEED'),
('call bez PASS_SPEED',T,'!hunt && u.aside === 0 && most > PASS_SPEED','!hunt && u.aside === 0'),
('stojacy konczy liste','packages/sim/src/systems/traffic-siren.ts','if (u.stuck > STOOD) continue;','if (u.stuck > STOOD) break;'),
('luk bez rzutu',P,'fwd: near * step + (x - p.x) * at.tx + (z - p.z) * at.tz, at','fwd: near * step, at'),
('jadacy na luku jak stojacy',P,'Math.max(0, c.car.vel.x * at.tx + c.car.vel.z * at.tz)','0'),
('powrot bez granicy skretu',D,'goal = Math.min(goal, Math.sqrt(LATERAL / Math.max(1e-9, curve)), turnSpeed(curve));','goal = Math.min(goal, Math.sqrt(LATERAL / Math.max(1e-9, curve)));'),
('margines boku x3',P,'(c.position.z - at.z) * at.tx) > half.w + side + margin','(c.position.z - at.z) * at.tx) > half.w + side + 3 * margin'),
('wejscie predkoscia zadana','packages/sim/src/systems/police-unit-body.ts','{ x: here.x + here.tx * (d + at * t), z: here.z + here.tz * (d + at * t) }','{ x: here.x + here.tx * (d + speed * t), z: here.z + here.tz * (d + speed * t) }')]
for n,f,a,b in M: assert open(f).read().count(a)==1,(n,open(f).read().count(a))
t=d['testy']+[x for g in('police-round*','police-one-way','traffic-*player*','traffic-golden') for x in glob.glob('packages/sim/test/'+g+'.test.ts') if x not in d['testy']]
print(len(t),t)
json.dump({'opis':'kontrola','testy':t,'mutacje':[dict(nazwa=n,plik=f,tekst=a,zamiana=b,oczekiwanie='pada') for n,f,a,b in M]},open('/tmp/claude-0/s/999399459739/scratchpad/v-rad2-mut.json','w'),ensure_ascii=False,indent=1)
