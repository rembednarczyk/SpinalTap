import json
W='/home/user/SpinalTap/.claude/worktrees/lampiony/';E='packages/engine/'
B=E+'src/npr/wet-beyond.ts';M=E+'src/npr/wet-mirror.ts';C=E+'src/renderer/mapcity/canyon-plan.ts';L=E+'src/renderer/mapcity/lantern-lines.ts';S=E+'src/renderer/mapcity/lantern-shader.ts'
T=lambda *n:[E+'test/'+x+'.test.ts' for x in n]
out=[]
def m(p,a,b,n=None,t=None):
    s=open(W+p).read(); assert s.count(a)==1,(p,a,s.count(a)); assert a!=b
    out.append({'nazwa':n or f'{a} -> {b}','plik':p,'tekst':a,'zamiana':b,'oczekiwanie':'pada','testy':t})
wb=T('wet-beyond')
for a,lo,hi in(('high: [5.2, 8]','high: [2.6, 8]','high: [5.2, 24]'),('aside: 6.5,','aside: 3.2,','aside: 19.5,'),('turn: 136','turn: 68','turn: 408'),('long: [5.3, 9]','long: [2.6, 9]','long: [5.3, 27]'),('wide: [0.28, 0.54]','wide: [0.14, 0.54]','wide: [0.28, 1.6]'),
  ('soft: [0.24, 0.38]','soft: [0.12, 0.38]','soft: [0.72, 0.38]'),('torn: 0.12','torn: 0.06','torn: 0.36'),('from: 0.1,','from: 0.05,','from: 0.3,'),('strong: 3.3','strong: 1.65','strong: 9.9'),('half: 0.05','half: 0.025','half: 0.15'),('grey: 0.9','grey: 0.45','grey: 2.7'),
  ('near: 0.35','near: 0.17','near: 0.8'),('side: [0.2, 0.55]','side: [0.1, 0.55]','side: [0.6, 0.55]'),('slim: 0.62','slim: 0.31','slim: 1.86'),('more: 1.7','more: 0.85','more: 5.1'),('aside: [0.16, 0.3]','aside: [0.08, 0.3]','aside: [0.16, 0.9]'),('up: [0.3, 0.45]','up: [0.15, 0.45]','up: [0.3, 1.35]')):
    m(B,a,lo,t=wb);m(B,a,hi,t=wb)
m(B,'soft: [0.24, 0.38]','soft: [0.24, 0.19]','koniec smugi krótszy',wb);m(B,'soft: [0.24, 0.38]','soft: [0.24, 0.5]','koniec smugi dłuższy',wb);m(B,'side: [0.2, 0.55]','side: [0.2, 0.27]','bok kadru ciemniejszy',wb)
for a,lo,hi in(('aside: [0.004, 0.02]','aside: [0.002, 0.02]','aside: [0.012, 0.02]'),('aside: [0.004, 0.02]','aside: [0.004, 0.01]','aside: [0.004, 0.06]'),('over: [0.96, 0.99]','over: [0.9, 0.99]','over: [0.985, 0.99]'),('over: [0.96, 0.99]','over: [0.96, 0.97]','over: [0.96, 1.1]')):
    m(B,a,lo,'pewność '+lo,wb);m(B,a,hi,'pewność '+hi,wb)
m(B,'"#ffa410", "#ff2470"','"#ff2470", "#ffa410"','barwy lampionów zamienione',wb)
m(B,'if (is > best)','if (is < best)','najdalszy lampion zamiast najbliższego',wb)
m(B,'rv.z > 0.01','rv.z > 0.1','promień od oka: próg w górę',wb);m(B,'rv.z > 0.01','rv.z > 0.001','promień od oka: próg w dół',wb)
m(B,'leaves.x > 0.0 && leaves.x < 1.0','leaves.x < 1.0','bez strażnika lewego brzegu',wb);m(B,'leaves.x > 0.0 && leaves.x < 1.0','leaves.x > 0.0','bez strażnika prawego brzegu',wb)
wt=T('wet-trace','wet-beyond')
m(M,'edge: [0.08, 0.22]','edge: [0.08, 0.11]',t=wt);m(M,'edge: [0.08, 0.22]','edge: [0.08, 0.66]',t=wt)
m(M,'* (1.0 - shown) * sky.a','* (1.0 - shown)','smugi także w dzień',wt);m(M,'* (1.0 - shown) * sky.a','* sky.a','smugi także tam, gdzie kadr trzyma odbicie',wt)
m(M,'sure * (1.0 - smoothstep','(1.0 - smoothstep','front bez pewności: skośne strzępy wracają',wt);m(M,'wetFrontGlsl(L.front[1])','wetFrontGlsl(L.front[0])','front do 2,5 m',wt);m(M,'gridGlsl(L.grid.at) + WET_BEYOND_GLSL','gridGlsl(L.grid.at) + WET_BEYOND_GLSL.replace("* much);", "* 0.0);")','smugi wyłączone',wt)
ll=T('lantern-lines')
m(L,'80.2, 1],','80.2, 1.2],','lampion przed dłonią muralu',ll);m(L,'80.2, 1],','80.2],','lampion przed twarzą muralu',ll);m(L,'77.9, 1.575],','77.9],','lampion przed CEBULARZEM',ll)
m(L,'for (let s: number = c.first ?? LANTERN.first','for (let s: number = LANTERN.first','pierwszy lampion bez własnego miejsca',ll)
m(L,'[354.52, 7.1, -79.84, 354.18, 5.7, -101.2,','[354.52, 6.8, -79.84, 354.18, 5.3, -101.2,','kabel przy x 354 z powrotem niżej',ll)
for a,lo,hi in(('x: [311.2, 319.1]','x: [310.9, 319.1]','x: [311.5, 319.1]'),('x: [311.2, 319.1]','x: [311.2, 318.8]','x: [311.2, 319.4]'),('y: [5, 6.1]','y: [4.7, 6.1]','y: [5.3, 6.1]'),('y: [5, 6.1]','y: [5, 5.8]','y: [5, 6.4]'),('over: 6.5','over: 3.25','over: 19.5'),('- KOI_BOARD.z) < 0.3','- KOI_BOARD.z) < 0.15','- KOI_BOARD.z) < 0.9')):
    m(C,a,lo,t=ll);m(C,a,hi,t=ll)
m(C,'a: offBoard({ ...a0, y: a0.y + lift })','a: { ...a0, y: a0.y + lift }','kabel przypadku: koniec a bez obejścia szyldu',ll);m(C,'b: offBoard({ ...b0, y: b0.y + lift })','b: { ...b0, y: b0.y + lift }','kabel przypadku: koniec b bez obejścia szyldu',ll)
lg=T('lantern-light','lantern-look')
for a,lo,hi in(('frameless: [11, 22]','frameless: [5.5, 22]','frameless: [21, 22]'),('frameless: [11, 22]','frameless: [11, 14]','frameless: [11, 66]'),('day: 0.8','day: 0.4','day: 2.4'),('noon: 0.55','noon: 0.27','noon: 1.65'),('cool: 0.62','cool: 0.31','cool: 1.86'),('blue: 0.2, white: 0.65','blue: 0.2, white: 0.32','blue: 0.2, white: 1.95')):
    m(S,a,lo,t=lg);m(S,a,hi,t=lg)
m(S,'* (1.0 - step(hue.b, hue.r)) * (1.0 - lamp)','* (1.0 - lamp)','jaśniej w dzień każda barwa',lg);m(S,'* (1.0 - step(hue.b, hue.r)) * (1.0 - lamp)','* (1.0 - step(hue.b, hue.r))','zimne jaśniejsze także nocą',lg)
json.dump({'opis':'ADR-0143, lampiony na deptaku: smugi w mokrym bruku poza górą kadru (G-2152), kable z dala od muralu, CEBULARZA i szyldu NEON KOI (G-2223, G-2214), szkło w dzień','testy':wb,'mutacje':out},open(W+'docs/mutacje/adr0143-lampiony.json','w'),ensure_ascii=False,indent=1)
print(len(out),len({x['nazwa'] for x in out}))
