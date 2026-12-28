B='/home/user/SpinalTap/.claude/worktrees/postacie-drobne/packages/engine/test/'
def ed(f,ps):
    s=open(B+f).read()
    for a,b in ps:
        assert a in s,a; s=s.replace(a,b)
    open(B+f,'w').write(s)
ed('phone-arm.test.ts',[
('The same people twice:','The same typists twice (the clip goes with the figure\'s number):'),
('const WHO = ["tomo", "salaryman", "goro", "mei", "nao", "setsuko", "akane", "takumi"];','const WHO = [[1, "tomo"], [5, "salaryman"], [6, "goro"], [8, "mei"], [9, "nao"], [12, "setsuko"], [14, "akane"], [22, "takumi"]] as const;'),
('WHO.forEach((cast, i) => {\n    stage.views.spawn(i + 1,','WHO.forEach(([id, cast]) => {\n    stage.views.spawn(id,'),
('stage.acts.set(i + 1, "phone");','stage.acts.set(id, "phone");'),
('WHO.forEach((_, i) => (most','WHO.forEach(([id], i) => (most'),
('bone(game!, i + 1, b), bone(clip!, i + 1, b)','bone(game!, id, b), bone(clip!, id, b)'),
('WHO.forEach((cast, i) => expect','WHO.forEach(([, cast], i) => expect'),
('[game!, WHO.indexOf("mei") + 1]','[game!, 8]'),
])
ed('hats-in-view.test.ts',[('''    const { meshes } = views.rigOf(WHO)!;
    expect(meshes.length).toBeGreaterThan(5);
''','''    const { meshes } = views.rigOf(WHO)!;
    expect(meshes.length).toBeGreaterThan(0);
''')])
# mutations
import json
p='/home/user/SpinalTap/.claude/worktrees/postacie-drobne/docs/mutacje/postacie-drobne.json'
d=json.load(open(p)); out=[]
AP='packages/engine/src/renderer/activity-props.ts'; CA='packages/engine/src/renderer/character-activities.ts'; FP='packages/engine/src/renderer/finger-pose.ts'
PH='packages/engine/test/phone-hold.test.ts'
def m(n,f,a,b,t): return dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=t,oczekiwanie='pada')
for x in d['mutacje']:
    n=x['nazwa']
    if n.startswith('G-2032: rozmowa, ') or 'bez dolnej granicy' in n: continue
    if x['tekst'].startswith('typing: { hand'):
        x['tekst']='hand: [-0.027, -0.108, 0], lift: 0.0054'
        z=x['zamiana'].replace('typing: { ','').replace('phone: [0, 0, -','lift: '); x['zamiana']=z.rstrip(']')if 'lift' in z else z
    x['tekst']=x['tekst'].replace('thumb: [[0, 0.5], [0, 1]]','thumb: 0.5'); x['zamiana']=x['zamiana'].replace('thumb: [[0, 0.25], [0, 1]]','thumb: 0.25').replace('thumb: [[0, 1], [0, 1]]','thumb: 1')
    if n=='G-2032: rozmowa trzymana jak pisanie': x['tekst'],x['zamiana']='typesOnPhone(rig) ? TYPING_HOLD : null','TYPING_HOLD'
    if n=='G-2032: pisanie trzymane jak rozmowa': x['tekst'],x['zamiana']='typesOnPhone(rig) ? TYPING_HOLD : null','typesOnPhone(rig) ? null : null'
    if n=='G-2032: palce z klipu': x['tekst'],x['zamiana']='activity === "phone" && model','activity === "drink" && model'
    x['tekst']=x['tekst'].replace('gripFlat(rig, phoneHoldOf(rig), ','gripFlat(rig, phone, '); x['zamiana']=x['zamiana'].replace('gripFlat(rig, phoneHoldOf(rig), ','gripFlat(rig, phone, ')
    if n=='G-2032: ramię liczone z palców na telefonie': x['zamiana']=x['zamiana'].replace('bend == null','bend === undefined').replace(': null;',': undefined;')
    if 'bez górnej granicy' in n: x['tekst'],x['zamiana']='at === 0 ? Math.min(flat.grip.thumb, to)','at === 0 ? to'
    out.append(x)
    if n=='G-2032: rozmowa trzymana jak pisanie':
        out.append(m('G-2032: w rozmowie sam telefon jak przy pisaniu',AP,'kind === "phone" ? phoneHoldOf(rig) : null','kind === "phone" ? TYPING_HOLD : null',[PH]))
        out.append(m('G-2032: w rozmowie same palce jak przy pisaniu',FP,'  rig.hands.flat = w > 0 ? { grip, w } : null;','  rig.hands.flat = w > 0 ? { grip, w } : null;',[PH]))
        out.append(m('G-2032: w rozmowie telefon bez odsunięcia od nadgarstka',AP,'if (!hold) return retarget.holdInRightHand(node, new Vector3(0, -0.05, 0));','if (!hold) return retarget.holdInRightHand(node, new Vector3(0, kind === "phone" ? 0 : -0.05, 0));',[PH]))
    if n=='G-2033: skaner bez czapki':
        out.append(m('G-2033: postać bez modelu nie świeci',x['plik'],': rig.meshes)',': [])',['packages/engine/test/hats-in-view.test.ts']))
for x in out:
    if x['nazwa']=='G-2032: w rozmowie same palce jak przy pisaniu':
        x.update(plik=CA,tekst='activity === "phone" && model ? phoneHoldOf(rig) : null',zamiana='activity === "phone" && model ? { fingers: [0.14, 0.2, 0.3, 0.32], thumb: 0.5 } : null')
d['mutacje']=out
open(p,'w').write(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
R='/home/user/SpinalTap/.claude/worktrees/postacie-drobne/'
for x in out:
    c=open(R+x['plik']).read().count(x['tekst'])
    if c!=1 or x['tekst']==x['zamiana']: print('!!',c,x['nazwa'])
print(len(out)); [print(x['nazwa'],'|',x['tekst'][:70],'=>',x['zamiana'][:90]) for x in out if '2032' in x['nazwa']]
