import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
d=json.load(open(S+'v-0145-skan.json')); d.sort(key=lambda x:-x['m'])
print(len(d),'ponad 5:',sum(x['m']>5 for x in d)); print(d[:14])
a=[x for x in d if x['way']==270 and x['over']==0.15][:2]
n=[x for x in d if x['over']==0][0]
p='tools/animations/src/porownaj/kucanie.ts'; t=open(p).read()
t=t.replace("export const CROUCHING: readonly Go[] = [","""const V: readonly Go[] = [
  go("v-boki", 4, walk(CROUCHED), ways(2, [270, 90])),
  go("v-180", 2.4, (t) => ({ speed: 0, crouch: 1, yaw: 180 * D * swept(t, 0.3, 0.7) })),
  go("v-stop-a", 3, (t) => ({ speed: CROUCHED * (1 - swept(t, 1.2 + %s, 0.15)), crouch: 1 }), () => 270 * D),
  go("v-stop-b", 3, (t) => ({ speed: CROUCHED * (1 - swept(t, 1.2 + %s, 0.15)), crouch: 1 }), () => 270 * D),
  go("v-stop-nagle", 3, (t) => ({ speed: t < 1.2 + %s ? CROUCHED : 0, crouch: 1 }), () => %s * D),
];
export const CROUCHING: readonly Go[] = [...V, """%(a[0]['d'],a[1]['d'],n['d'],n['way']),1); open(p,'w').write(t)
p='tools/animations/src/porownaj/film/shots.ts'; t=open(p).read()
i=t.index("export const CROUCH_SHOTS"); j=t.index("];",i)+2
f=lambda x:round(1.2+x['d']-0.3,3)
s="""export const CROUCH_SHOTS: readonly Shot[] = [
  { take: "v-boki", name: "krok w lewo, potem w prawo, tempo gry", from: 0, seconds: 4, slow: 1, camera: QUARTER },
  { take: "v-180", name: "obrót o 180 stopni, tempo gry", from: 0.1, seconds: 1.5, slow: 1, camera: QUARTER },
  { take: "v-180", name: "obrót o 180 stopni, 4 razy wolniej", from: 0.25, seconds: 1, slow: 4, camera: QUARTER },
"""
for k,x in (('a',a[0]),('b',a[1])):
  s+='  { take: "v-stop-%s", name: "najgorsze zatrzymanie %s w lewo, tempo gry", from: %s, seconds: 1.3, slow: 1, camera: QUARTER },\n'%(k,k,f(x))
s+='  { take: "v-stop-a", name: "najgorsze zatrzymanie a w lewo, 4 razy wolniej", from: %s, seconds: 0.9, slow: 4, camera: QUARTER },\n'%round(f(a[0])+0.15,3)
s+='  { take: "v-stop-nagle", name: "nagłe zatrzymanie (klawisz), tempo gry", from: %s, seconds: 1.3, slow: 1, camera: BESIDE },\n];'%f(n)
t=t[:i]+s+t[j:]; open(p,'w').write(t)
p='tools/animations/src/porownaj/film/film.ts'; t=open(p).read()
t=t.replace('["dzis", "dziś"], ["nowe", "nowe"]','["dzis", "przyjęty film3"], ["nowe", "teraz HEAD"]'); open(p,'w').write(t)
