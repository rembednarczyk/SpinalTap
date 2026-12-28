import json,re,sys
R='/home/user/SpinalTap/.claude/worktrees/tulow/'
r='packages/engine/src/renderer/'; n='packages/engine/src/npr/'; t='packages/engine/test/'
T={'dent':[t+'cloth-dent.test.ts'],'room':[t+'cloth-room.test.ts'],'under':[t+'cloth-under.test.ts'],'skin':[t+'skin-under.test.ts'],'clips':[t+'upper-clips.test.ts'],'fit':[t+'upper-fit.test.ts'],'skirt':[t+'skirt-under.test.ts'],'cast':[t+'arm-clip.test.ts'],'whole':[t+'whole-figure.test.ts'],'thru':[t+'skin-through.test.ts']}
M=[]
def m(name,f,a,b,tests,exp='pada'):
    s=open(R+f).read(); c=s.count(a)
    if c!=1: print('!!',name,f,c,repr(a)); return
    M.append(dict(nazwa=name,plik=f,tekst=a,zamiana=b,oczekiwanie=exp,testy=sum([T[x] for x in tests.split()],[])))
def num(v): return ('%.6f'%v).rstrip('0').rstrip('.')
def prog(f,names,tests,exp='pada'):
    s=open(R+f).read()
    for k in names.split():
        d=re.search(r'const %s(: number)? = ([\d.]+);'%k,s); v=float(d.group(2))
        for lab,q in (('x0,5',.5),('x3',3)):
            m(f"{f.split('/')[-1][:-3]} {k} {lab}",f,d.group(0),f"const {k} = {num(v*q)};",tests,exp)
def para(f,k,old,news,tests):
    for i,b in enumerate(news): m(f"{f.split('/')[-1][:-3]} {k} {['w dół','w górę'][i%2] if len(news)<=2 else i+1}",f,old,b,tests)
prog(n+'cloth-dent.ts','DENT_FLAG DENT_SCALE','dent room')
prog(n+'cloth-dent.ts','SOFT BESIDE SLOPE HANGS LOW ROUND EDGE_LESS TURNED_LESS UNDER MOST_ROOM','dent')
c=n+'cloth-dent.ts'
para(c,'LOOSE','[0.025, 0.045] as const',['[0.0125, 0.0225] as const','[0.075, 0.135] as const'],'dent')
para(c,'HEM głębokość','const HEM = [0.035, 0.075]',['const HEM = [0.0175, 0.075]','const HEM = [0.105, 0.075]'],'dent')
para(c,'HEM odległość','const HEM = [0.035, 0.075]',['const HEM = [0.035, 0.0375]','const HEM = [0.035, 0.225]'],'dent')
para(c,'EDGE','[-0.12, 0] as const',['[-0.06, 0] as const','[-0.36, 0] as const'],'dent')
para(c,'EDGE_BESIDE','[0.12, 0.26] as const',['[0.06, 0.13] as const','[0.36, 0.78] as const'],'dent')
para(c,'REACH','[0.16, 0.24] as const',['[0.08, 0.12] as const','[0.48, 0.72] as const'],'dent')
m('cloth-dent wpis w skórowanie bez warunku na drugi raz',c,'if (declaration.includes("dentRows")) return;','','dent')
m('cloth-dent brak ubytku światła w nocy',c,'dentEdge() * step(0.001, rimStrength)','step(0.001, rimStrength)','dent')
prog(r+'cloth-room.ts','OFF_SKIN OFF_LEGS SLEEVE TROUSERS MOST_THICK','room')
prog(r+'cloth-room.ts','SLICE','room','przechodzi')
c=r+'cloth-room.ts'
para(c,'przedramię najmniej 3 cm','Math.max(0.03, Math.min(MOST_THICK',['Math.max(0.015, Math.min(MOST_THICK','Math.max(0.09, Math.min(MOST_THICK'],'room')
para(c,'przedramię większość punktów','off.length * 0.8',['off.length * 0.4','off.length * 0.95'],'room')
para(c,'przedramię udział kości','if (own < 0.6) continue;',['if (own < 0.3) continue;','if (own < 0.9) continue;'],'room')
m('cloth-room raz na geometrię',c,'if (!geometry || !mesh.skeleton || done.has(geometry) ||','if (!geometry || !mesh.skeleton ||','room','przechodzi')
m('cloth-room pas pod górą nie liczy się osobno',c,'(1 - (under?.[v] ?? 0))','1','room')
prog(r+'cloth-under.ts','MOUTH BELOW APART THROUGH','under')
prog(r+'cloth-under.ts','SLICE','under','przechodzi')
c=r+'cloth-under.ts'
para(c,'CLOSE','[0.02, 0.04] as const',['[0.01, 0.02] as const','[0.06, 0.12] as const'],'under')
m('cloth-under bok otwartej góry',c,' && [-MOUTH, MOUTH].every((s) => top.over(x + dz * s, y, z - dx * s, dx, dz))','','under')
m('cloth-under pudełka zostają',c,'for (const [of, box] of boxes)','for (const [of, box] of boxes.slice(0, 0))','under')
m('cloth-under raz na geometrię',c,'&& (m as Mesh).geometry && !done.has((m as Mesh).geometry!)','&& (m as Mesh).geometry','under')
m('cloth-under skóra tylko pod tkaniną nóg z zapasem w dół',c,'[0, MOUTH].every((down)','[0].every((down)','under')
prog(r+'skin-under.ts','ROUND MOUTH UNDER NECK CLOTH LIES EDGE LIMBS','skin')
prog(r+'skin-under.ts','SLICE','skin','przechodzi')
prog(r+'skirt-cloth.ts','ROW NARROWS','room')
c=r+'skirt-cloth.ts'
para(c,'STRIDE','[-0.5, -0.25, 0, 0.25, 0.5] as const',['[-0.25, -0.125, 0, 0.125, 0.25] as const','[-1.5, -0.75, 0, 0.75, 1.5] as const'],'room')
m('skirt-cloth góra pod spódnicą z tyłu',c,'at[i * 3 + 2]! < 0 ? roomToTop(over, p, waist) : Infinity','Infinity','room skirt')
m('skirt-cloth góra także z przodu',c,'at[i * 3 + 2]! < 0 ? roomToTop(over, p, waist) : Infinity','roomToTop(over, p, waist)','room skirt')
m('skirt-cloth góra nad pasem',c,'LEVELS.filter((up) => y + up <= waist)','LEVELS','room')
prog(r+'skirt-under.ts','WAIST HEM ARM','skirt')
c=r+'skirt-under.ts'
m('skirt-under cień bez krótkiej spódnicy',c,'if (this.on && drawsMoonShadow(mesh.getScene()))','if (false)','skirt')
m('skirt-under po cieniu zostaje całość',c,'if (this.on) draw(mesh, drawn);','','skirt')
m('skirt-under zdjęcie wyglądu',c,'    this.sync(false);\n','','skirt')
prog(r+'back-pack.ts','LEANS TURNS','clips')
c=r+'back-pack.ts'
para(c,'STRAPS','new Vector3(0, 0.04, -0.06)',['new Vector3(0, 0.02, -0.03)','new Vector3(0, 0.12, -0.18)'],'clips')
prog(r+'clips/upper-clips.ts','LEANT LEANT_FREE EASE LEANS SPRINT_LEAN','clips')
c=r+'clips/upper-clips.ts'
para(c,'RUN_ON','(10 * Math.PI)',['(5 * Math.PI)','(30 * Math.PI)'],'clips')
para(c,'WALK_BACK','(3 * Math.PI)',['(1.5 * Math.PI)','(9 * Math.PI)'],'clips')
m('upper-clips ręce mimo zajętych',c,'const free = armsFree(rig);','const free = 1;','clips cast')
m('upper-clips ręce mimo rany',c,' * (1 - limpOf(rig.hurt ?? 0))','','cast')
m('upper-clips tyłem klip',c,' * free * (1 - limpOf(rig.hurt ?? 0)) * f.share',' * free * (1 - limpOf(rig.hurt ?? 0))','cast')
c=r+'clips/arms-free.ts'
for k in ['rig.grip','rig.handsBusy','rig.swing','rig.leftHold','rig.stagger > 0','rig.roll !== null','rig.ladderOut','rig.cover']: m('arms-free bez '+k,c,k+' || ','','clips')
m('arms-free osłona bez udziału',c,'(1 - rig.guard)','1','clips')
c=r+'spine-bend.ts'
para(c,'udział dołu pleców','"spine"], 0.35]',['"spine"], 0.175]','"spine"], 1.05]'],'clips')
para(c,'udział środka pleców','"chest"], 0.7]',['"chest"], 0.35]','"chest"], 2.1]'],'clips')
para(c,'udział szyi','"neck"], 0.5]',['"neck"], 0.25]','"neck"], 1.5]'],'clips')
prog(r+'upper-fit.ts','GAP PHASES FADES','fit')
c=r+'upper-fit.ts'
para(c,'OUT','[OUT, BACK] = [16, 4]',['[OUT, BACK] = [8, 4]','[OUT, BACK] = [48, 4]'],'fit')
para(c,'BACK','[OUT, BACK] = [16, 4]',['[OUT, BACK] = [16, 2]','[OUT, BACK] = [16, 12]'],'fit')
m('upper-fit LEAST w dół',c,'[-0.12, 0.45, 0.01]','[-0.06, 0.45, 0.01]','fit')
m('upper-fit LEAST w górę (równoważna: szukanie zaczyna głębiej w ciele i kończy w tym samym miejscu)',c,'[-0.12, 0.45, 0.01]','[-0.36, 0.45, 0.01]','fit','przechodzi')
para(c,'MOST','[-0.12, 0.45, 0.01]',['[-0.12, 0.05, 0.01]','[-0.12, 1.35, 0.01]'],'fit')
para(c,'STEP','[-0.12, 0.45, 0.01]',['[-0.12, 0.45, 0.005]','[-0.12, 0.45, 0.03]'],'fit')
para(c,'PALM grubość','thick: 0.04',['thick: 0.02','thick: 0.12'],'fit')
para(c,'PALM w dół','down: 0.75',['down: 0.375','down: 2.25'],'fit')
para(c,'PALM palce','fingers: 0.03',['fingers: 0.015','fingers: 0.09'],'fit')
para(c,'PALM do środka','in: 0.012',['in: 0.006','in: 0.036'],'fit')
for a,te in (('  hideSkinUnderTucked(meshes);\n','thru'),('  hideSkinUnder(meshes);\n','fit'),('  hideSkinOfBack(meshes);\n','fit')): m('upper-fit bez '+a.strip(),c,a,'','fit')
m('upper-fit pas nie idzie z górą',c,'tuckUnderTop(meshes)','new Map()','fit')
m('upper-fit ugięcie bez skali odległości',c,'const w = turned * gives;','const w = turned;','fit')
c=r+'character-models.ts'
m('character-models ubranie nie ustępuje',c,'      pressCloth(rig, d.retarget, givesAt(off, this.deps.dentReach ?? 0));\n','','fit')
m('character-models model zostawia plecy',c,'    rig.chest?.dispose();\n    delete rig.chest;\n','','fit')
m('character-models model zostawia dopasowanie',c,'    delete rig.upper;\n','','fit')
c=r+'character-views.ts'
m('character-views bez odsuwania dłoni',c,'      keepOffBody(v.rig, dt);\n','','fit')
m('character-views zasięg ugięcia nie dochodzi',c,'dentReach: deps.dentReach ?? 0','dentReach: 0','fit')
c=r+'arm-clear.ts'
m('arm-clear stary kod mimo klipu',c,'const left = 1 - upperShown(rig);','const left = 1;','cast')
c=r+'babylon-renderer.ts'
m('babylon-renderer ?ubranie=sztywne nie działa',c,'clothGives ? tier.dentReach : 0','tier.dentReach','fit')
m('babylon-renderer przełącznik nie dochodzi',c,'options.coverPreview, options.clothGives)','options.coverPreview)','fit')
c=n+'quality.ts'
m('quality low ugina',c,'sheetReach: 0, dentReach: 0','sheetReach: 0, dentReach: 16','fit')
for q in ('medium','high'):
    s=open(R+c).read(); line=[l for l in s.split('\n') if l.startswith('  '+q+':')][0]; a=line[:line.index('dentReach: 16')+13]
    m(f'quality {q} x0,5',c,a,a[:-2]+'8','fit'); m(f'quality {q} x3',c,a,a[:-2]+'48','fit')
c=r+'model-apron.ts'
m('model-apron kamizelka sztywna',c,'front: false, legs: false, lift: 0.012, gives: true','front: false, legs: false, lift: 0.012, gives: false','fit')
m('model-apron płyta ustępuje',c,'lift: 0.025, gives: false','lift: 0.025, gives: true','fit')
c=r+'model-dress.ts'
m('model-dress plecak ze światłem na brzegach',c,'items === packs ? "charStiff" : "charVertexColor"','"charVertexColor"','fit')
m('model-dress plecak idzie z całą klatką',c,'    if (pack) restPack(rig, pack, fit);\n','','fit')
m('model-dress krótka spódnica zostaje',c,'    under?.sync(skirtShows(rig));\n','','skirt')
m('model-dress zdjęcie wyglądu bez krótkiej spódnicy',c,'      under?.undo();\n','','skirt')
c=n+'presets.ts'
m('presets charStiff ze światłem',c,'{ base: "#ffffff", ...CHAR, rimStrength: 0 }','{ base: "#ffffff", ...CHAR }','fit')
m('death-clips tułów zostaje skręcony po śmierci w biegu',r+'clips/death-clips.ts','  dropUpper(rig, dt);\n','','cast')
c=r+'clips/upper-clips.ts'
para(c,'puszczenie przy śmierci','follow(s.chest, 0, dt * EASE)]',['follow(s.chest, 0, dt * EASE * 0.5)]','follow(s.chest, 0, dt * EASE * 3)]'],'cast')
m('upper-clips ręce zostają klipem po śmierci',c,'[follow(s.w, 0, dt * EASE), ','[s.w, ','cast')
m('cloth-room fartuch na ośmiu kościach ustępuje',r+'cloth-room.ts',' || isStiff(mesh)) continue;',') continue;','whole')
m('cloth-under fartuch na ośmiu kościach idzie z górą',r+'cloth-under.ts',' && !isStiff(m)','','under')
json.dump(dict(opis='Tułów i ręce z klipu, ustępujące ubranie i ukryta skóra (G-2110): progi w obie strony i miejsca podłączenia.',testy=T['fit'],mutacje=M),open(R+'docs/mutacje/tulow-z-klipow.json','w'),ensure_ascii=False,indent=2); print(len(M))
